from fastapi import FastAPI, APIRouter, HTTPException, Depends, WebSocket, WebSocketDisconnect, Query, Body, File, UploadFile
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import asyncio
import resend
import json
import cloudinary
import cloudinary.uploader
import re
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret_key')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 72

# Resend setup
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')

# Cloudinary setup
cloudinary.config(
    cloud_name=os.environ.get('CLOUDINARY_CLOUD_NAME', ''),
    api_key=os.environ.get('CLOUDINARY_API_KEY', ''),
    api_secret=os.environ.get('CLOUDINARY_API_SECRET', ''),
    secure=True
)

# Create the main app
app = FastAPI(title="Internify CM API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# WebSocket Connection Manager with online status
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.online_users: set = set()
    
    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.online_users.add(user_id)
        logger.info(f"User {user_id} connected")
        # Broadcast online status
        await self.broadcast_status(user_id, True)
    
    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        self.online_users.discard(user_id)
        logger.info(f"User {user_id} disconnected")
        asyncio.create_task(self.broadcast_status(user_id, False))
    
    def is_online(self, user_id: str) -> bool:
        return user_id in self.online_users
    
    async def broadcast_status(self, user_id: str, is_online: bool):
        for uid, connection in self.active_connections.items():
            if uid != user_id:
                try:
                    await connection.send_json({
                        "type": "user_status",
                        "user_id": user_id,
                        "is_online": is_online
                    })
                except:
                    pass
    
    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(message)
            except Exception as e:
                logger.error(f"Error sending message to {user_id}: {e}")
    
    async def broadcast(self, message: dict, exclude_user: str = None):
        for user_id, connection in self.active_connections.items():
            if user_id != exclude_user:
                try:
                    await connection.send_json(message)
                except Exception as e:
                    logger.error(f"Error broadcasting to {user_id}: {e}")

manager = ConnectionManager()

# ============== PYDANTIC MODELS ==============

class StudentRegistration(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    school: str
    university_level: str  # 'freshman', 'sophomore', 'junior', 'senior', 'graduate', 'phd'
    speciality: str
    skills: List[str] = []
    location: Optional[str] = ""

class BusinessRegistration(BaseModel):
    email: EmailStr
    password: str
    full_name: str  # Contact person name
    company_name: str
    business_email: EmailStr
    company_website: Optional[str] = ""
    company_size: str  # '1-10', '11-50', '51-200', '201-500', '500+'
    company_location: str
    company_description: Optional[str] = ""

class UserProfile(BaseModel):
    user_id: str
    email: str
    full_name: str
    user_type: str
    bio: Optional[str] = ""
    location: Optional[str] = ""
    profile_photo: Optional[str] = ""
    cover_photo: Optional[str] = ""
    skills: Optional[List[str]] = []
    education: Optional[str] = ""
    school: Optional[str] = ""
    university_level: Optional[str] = ""
    speciality: Optional[str] = ""
    company_name: Optional[str] = ""
    company_description: Optional[str] = ""
    business_email: Optional[str] = ""
    company_website: Optional[str] = ""
    company_size: Optional[str] = ""
    company_location: Optional[str] = ""
    website: Optional[str] = ""
    followers_count: int = 0
    following_count: int = 0
    posts_count: int = 0
    internships_applied: int = 0
    candidates_count: int = 0
    is_premium: bool = False
    is_verified: bool = False
    created_at: str
    
class UserLogin(BaseModel):
    email: EmailStr
    password: str

class PasswordResetRequest(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

class PostCreate(BaseModel):
    content: str
    media_urls: Optional[List[str]] = []
    media_types: Optional[List[str]] = []  # 'image', 'video'
    is_internship: bool = False
    internship_id: Optional[str] = None
    tagged_users: Optional[List[str]] = []  # List of user_ids tagged

class PostResponse(BaseModel):
    post_id: str
    user_id: str
    user_name: str
    user_photo: str
    user_type: str
    content: str
    media_urls: List[str]
    media_types: List[str]
    is_internship: bool
    internship_id: Optional[str]
    likes_count: int
    comments_count: int
    shares_count: int
    reposts_count: int
    is_liked: bool
    is_reposted: bool
    tagged_users: List[dict]
    original_post: Optional[dict] = None  # For reposts
    created_at: str

class CommentCreate(BaseModel):
    content: str
    parent_comment_id: Optional[str] = None  # For replies

class CommentResponse(BaseModel):
    comment_id: str
    post_id: str
    user_id: str
    user_name: str
    user_photo: str
    content: str
    parent_comment_id: Optional[str]
    likes_count: int
    replies_count: int
    is_liked: bool
    created_at: str

class InternshipCreate(BaseModel):
    title: str
    description: str
    requirements: List[str]
    location: str
    duration: str
    stipend: Optional[str] = ""
    deadline: str
    skills_required: List[str]

class InternshipResponse(BaseModel):
    internship_id: str
    business_id: str
    business_name: str
    business_photo: str
    title: str
    description: str
    requirements: List[str]
    location: str
    duration: str
    stipend: str
    deadline: str
    skills_required: List[str]
    applications_count: int
    is_active: bool
    created_at: str

class ApplicationCreate(BaseModel):
    internship_id: str
    cover_letter: Optional[str] = ""

class ApplicationResponse(BaseModel):
    application_id: str
    internship_id: str
    internship_title: str
    student_id: str
    student_name: str
    student_photo: str
    student_email: str
    cover_letter: str
    status: str
    created_at: str

class MessageCreate(BaseModel):
    receiver_id: str
    content: str
    shared_post_id: Optional[str] = None  # For sharing posts

class MessageResponse(BaseModel):
    message_id: str
    conversation_id: str
    sender_id: str
    sender_name: str
    sender_photo: str
    receiver_id: str
    content: str
    shared_post: Optional[dict] = None
    is_read: bool
    is_delivered: bool
    read_at: Optional[str] = None
    created_at: str

class ConversationResponse(BaseModel):
    conversation_id: str
    participant_id: str
    participant_name: str
    participant_photo: str
    is_online: bool
    last_message: str
    last_message_time: str
    unread_count: int

class NotificationResponse(BaseModel):
    notification_id: str
    user_id: str
    type: str
    title: str
    message: str
    related_id: Optional[str]
    is_read: bool
    created_at: str

class PaymentCreate(BaseModel):
    phone_number: str
    amount: float = 5000

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    location: Optional[str] = None
    profile_photo: Optional[str] = None
    cover_photo: Optional[str] = None
    skills: Optional[List[str]] = None
    education: Optional[str] = None
    school: Optional[str] = None
    university_level: Optional[str] = None
    speciality: Optional[str] = None
    company_name: Optional[str] = None
    company_description: Optional[str] = None
    business_email: Optional[str] = None
    company_website: Optional[str] = None
    company_size: Optional[str] = None
    company_location: Optional[str] = None
    website: Optional[str] = None

class SearchFilters(BaseModel):
    query: Optional[str] = ""
    location: Optional[str] = ""
    skills: Optional[List[str]] = []
    user_type: Optional[str] = ""  # 'student', 'business'
    university_level: Optional[str] = ""
    company_size: Optional[str] = ""

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, expiry_hours: int = JWT_EXPIRATION_HOURS) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=expiry_hours)
    payload = {"user_id": user_id, "exp": expiration}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload.get("user_id")
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    user_id = verify_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ============== EMAIL HELPERS ==============

async def send_verification_email(email: str, name: str, code: str):
    """Send verification email using Resend"""
    try:
        html_content = f"""
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="display: inline-block; background: linear-gradient(135deg, #166534, #84cc16); padding: 16px; border-radius: 16px;">
                        <span style="font-size: 28px; color: white;">💼</span>
                    </div>
                </div>
                <h1 style="color: #166534; text-align: center; margin-bottom: 10px; font-size: 28px;">Welcome to Internify CM!</h1>
                <p style="color: #64748b; text-align: center; margin-bottom: 30px;">Hi {name}, thank you for joining us!</p>
                <p style="color: #334155; text-align: center; margin-bottom: 20px;">Your verification code is:</p>
                <div style="background: linear-gradient(135deg, #f0fdf4, #ecfccb); padding: 30px; text-align: center; border-radius: 12px; margin: 20px 0; border: 2px dashed #166534;">
                    <span style="font-size: 42px; font-weight: bold; color: #166534; letter-spacing: 8px; font-family: monospace;">{code}</span>
                </div>
                <p style="color: #64748b; text-align: center; font-size: 14px;">This code expires in 24 hours.</p>
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                <p style="color: #94a3b8; text-align: center; font-size: 12px;">
                    If you didn't create an account, you can safely ignore this email.
                </p>
            </div>
        </div>
        """
        params = {
            "from": SENDER_EMAIL,
            "to": [email],
            "subject": "🎯 Verify your Internify CM account",
            "html": html_content
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Verification email sent to {email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send verification email: {e}")
        return False

async def send_password_reset_email(email: str, name: str, reset_token: str):
    """Send password reset email using Resend"""
    try:
        # Create a short code from token for easier entry
        reset_code = reset_token[:8].upper()
        
        html_content = f"""
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; background: #f8fafc;">
            <div style="background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="display: inline-block; background: linear-gradient(135deg, #166534, #84cc16); padding: 16px; border-radius: 16px;">
                        <span style="font-size: 28px; color: white;">🔐</span>
                    </div>
                </div>
                <h1 style="color: #166534; text-align: center; margin-bottom: 10px; font-size: 28px;">Reset Your Password</h1>
                <p style="color: #64748b; text-align: center; margin-bottom: 30px;">Hi {name}, we received a request to reset your password.</p>
                <p style="color: #334155; text-align: center; margin-bottom: 20px;">Your password reset code is:</p>
                <div style="background: linear-gradient(135deg, #fef3c7, #fde68a); padding: 30px; text-align: center; border-radius: 12px; margin: 20px 0; border: 2px dashed #d97706;">
                    <span style="font-size: 42px; font-weight: bold; color: #d97706; letter-spacing: 8px; font-family: monospace;">{reset_code}</span>
                </div>
                <p style="color: #64748b; text-align: center; font-size: 14px;">This code expires in 1 hour.</p>
                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;">
                <p style="color: #94a3b8; text-align: center; font-size: 12px;">
                    If you didn't request a password reset, you can safely ignore this email.
                </p>
            </div>
        </div>
        """
        params = {
            "from": SENDER_EMAIL,
            "to": [email],
            "subject": "🔐 Reset your Internify CM password",
            "html": html_content
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Password reset email sent to {email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send password reset email: {e}")
        return False

# ============== CLOUDINARY HELPERS ==============

async def upload_to_cloudinary(file: UploadFile, folder: str = "internify", resource_type: str = "auto"):
    """Upload file to Cloudinary"""
    try:
        contents = await file.read()
        
        # Check file size (50MB max for videos, 10MB for images)
        max_size = 50 * 1024 * 1024 if resource_type == "video" else 10 * 1024 * 1024
        if len(contents) > max_size:
            raise HTTPException(status_code=400, detail=f"File too large. Max size: {max_size // (1024*1024)}MB")
        
        # Upload to cloudinary
        result = await asyncio.to_thread(
            cloudinary.uploader.upload,
            contents,
            folder=folder,
            resource_type=resource_type,
            eager=[
                {"width": 400, "height": 400, "crop": "fill"} if resource_type == "image" else {}
            ] if resource_type == "image" else None
        )
        
        return {
            "success": True,
            "url": result.get("secure_url"),
            "public_id": result.get("public_id"),
            "resource_type": result.get("resource_type"),
            "format": result.get("format"),
            "width": result.get("width"),
            "height": result.get("height"),
            "duration": result.get("duration")  # For videos
        }
    except Exception as e:
        logger.error(f"Cloudinary upload error: {e}")
        return {"success": False, "error": str(e)}

async def delete_from_cloudinary(public_id: str, resource_type: str = "image"):
    """Delete file from Cloudinary"""
    try:
        result = await asyncio.to_thread(
            cloudinary.uploader.destroy,
            public_id,
            resource_type=resource_type
        )
        return result.get("result") == "ok"
    except Exception as e:
        logger.error(f"Cloudinary delete error: {e}")
        return False

# ============== TAGGING HELPERS ==============

def extract_tagged_users(content: str) -> List[str]:
    """Extract @username mentions from content"""
    pattern = r'@(\w+)'
    mentions = re.findall(pattern, content)
    return mentions

async def resolve_tagged_users(usernames: List[str]) -> List[dict]:
    """Resolve usernames to user objects"""
    users = []
    for username in usernames:
        user = await db.users.find_one(
            {"$or": [{"full_name": {"$regex": f"^{username}$", "$options": "i"}}]},
            {"_id": 0, "user_id": 1, "full_name": 1, "profile_photo": 1}
        )
        if user:
            users.append(user)
    return users

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register/student")
async def register_student(data: StudentRegistration):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    verification_code = str(uuid.uuid4())[:6].upper()
    
    user_doc = {
        "user_id": user_id,
        "email": data.email,
        "full_name": data.full_name,
        "user_type": "student",
        "password": hash_password(data.password),
        "bio": "",
        "location": data.location,
        "profile_photo": "",
        "cover_photo": "",
        "skills": data.skills,
        "school": data.school,
        "university_level": data.university_level,
        "speciality": data.speciality,
        "education": f"{data.speciality} at {data.school}",
        "company_name": "",
        "company_description": "",
        "business_email": "",
        "company_website": "",
        "company_size": "",
        "company_location": "",
        "website": "",
        "followers_count": 0,
        "following_count": 0,
        "posts_count": 0,
        "internships_applied": 0,
        "candidates_count": 0,
        "is_premium": False,
        "is_verified": False,
        "verification_code": verification_code,
        "verification_code_expires": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Send verification email
    email_sent = await send_verification_email(data.email, data.full_name, verification_code)
    
    token = create_token(user_id)
    return {
        "message": "Registration successful. Please check your email for verification code.",
        "token": token,
        "user_id": user_id,
        "email_sent": email_sent,
        "verification_code": verification_code if not email_sent else None  # Only show if email failed
    }

@api_router.post("/auth/register/business")
async def register_business(data: BusinessRegistration):
    existing = await db.users.find_one({"email": data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    verification_code = str(uuid.uuid4())[:6].upper()
    
    user_doc = {
        "user_id": user_id,
        "email": data.email,
        "full_name": data.full_name,
        "user_type": "business",
        "password": hash_password(data.password),
        "bio": "",
        "location": data.company_location,
        "profile_photo": "",
        "cover_photo": "",
        "skills": [],
        "school": "",
        "university_level": "",
        "speciality": "",
        "education": "",
        "company_name": data.company_name,
        "company_description": data.company_description,
        "business_email": data.business_email,
        "company_website": data.company_website,
        "company_size": data.company_size,
        "company_location": data.company_location,
        "website": data.company_website,
        "followers_count": 0,
        "following_count": 0,
        "posts_count": 0,
        "internships_applied": 0,
        "candidates_count": 0,
        "is_premium": False,
        "is_verified": False,
        "verification_code": verification_code,
        "verification_code_expires": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    # Send verification email
    email_sent = await send_verification_email(data.email, data.full_name, verification_code)
    
    token = create_token(user_id)
    return {
        "message": "Registration successful. Please check your email for verification code.",
        "token": token,
        "user_id": user_id,
        "email_sent": email_sent,
        "verification_code": verification_code if not email_sent else None
    }

# Keep legacy register endpoint for compatibility
@api_router.post("/auth/register")
async def register_legacy(email: EmailStr = Body(...), password: str = Body(...), 
                          full_name: str = Body(...), user_type: str = Body(...)):
    if user_type == "student":
        data = StudentRegistration(
            email=email, password=password, full_name=full_name,
            school="Not specified", university_level="Not specified",
            speciality="Not specified", skills=[]
        )
        return await register_student(data)
    else:
        data = BusinessRegistration(
            email=email, password=password, full_name=full_name,
            company_name="Not specified", business_email=email,
            company_size="Not specified", company_location="Not specified"
        )
        return await register_business(data)

@api_router.post("/auth/verify")
async def verify_email(code: str = Body(..., embed=True), current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"user_id": current_user["user_id"]})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.get("is_verified"):
        return {"message": "Email already verified"}
    
    if user.get("verification_code") == code.upper():
        # Check expiry
        expires = user.get("verification_code_expires")
        if expires and datetime.fromisoformat(expires) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Verification code expired")
        
        await db.users.update_one(
            {"user_id": current_user["user_id"]},
            {"$set": {"is_verified": True}, "$unset": {"verification_code": "", "verification_code_expires": ""}}
        )
        return {"message": "Email verified successfully"}
    else:
        raise HTTPException(status_code=400, detail="Invalid verification code")

@api_router.post("/auth/resend-verification")
async def resend_verification(current_user: dict = Depends(get_current_user)):
    if current_user.get("is_verified"):
        raise HTTPException(status_code=400, detail="Email already verified")
    
    verification_code = str(uuid.uuid4())[:6].upper()
    
    await db.users.update_one(
        {"user_id": current_user["user_id"]},
        {"$set": {
            "verification_code": verification_code,
            "verification_code_expires": (datetime.now(timezone.utc) + timedelta(hours=24)).isoformat()
        }}
    )
    
    email_sent = await send_verification_email(
        current_user["email"], 
        current_user["full_name"], 
        verification_code
    )
    
    return {
        "message": "Verification code sent",
        "email_sent": email_sent,
        "verification_code": verification_code if not email_sent else None
    }

@api_router.post("/auth/forgot-password")
async def forgot_password(data: PasswordResetRequest):
    user = await db.users.find_one({"email": data.email})
    if not user:
        # Don't reveal if email exists
        return {"message": "If an account exists with this email, you will receive a password reset code."}
    
    reset_token = str(uuid.uuid4())
    reset_code = reset_token[:8].upper()
    
    await db.users.update_one(
        {"email": data.email},
        {"$set": {
            "reset_token": reset_token,
            "reset_code": reset_code,
            "reset_token_expires": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        }}
    )
    
    await send_password_reset_email(data.email, user["full_name"], reset_token)
    
    return {"message": "If an account exists with this email, you will receive a password reset code."}

@api_router.post("/auth/reset-password")
async def reset_password(code: str = Body(...), new_password: str = Body(...)):
    user = await db.users.find_one({"reset_code": code.upper()})
    if not user:
        raise HTTPException(status_code=400, detail="Invalid reset code")
    
    expires = user.get("reset_token_expires")
    if expires and datetime.fromisoformat(expires) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset code expired")
    
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {
            "$set": {"password": hash_password(new_password)},
            "$unset": {"reset_token": "", "reset_code": "", "reset_token_expires": ""}
        }
    )
    
    return {"message": "Password reset successful. You can now login with your new password."}

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["user_id"])
    return {
        "token": token,
        "user_id": user["user_id"],
        "user_type": user["user_type"],
        "is_verified": user.get("is_verified", False)
    }

@api_router.get("/auth/me", response_model=UserProfile)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserProfile(**current_user)

# ============== UPLOAD ROUTES ==============

@api_router.post("/upload/image")
async def upload_image(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload an image to Cloudinary"""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    result = await upload_to_cloudinary(file, folder=f"internify/images/{current_user['user_id']}", resource_type="image")
    
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error", "Upload failed"))
    
    return result

@api_router.post("/upload/video")
async def upload_video(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload a video to Cloudinary (max 30 seconds, 50MB)"""
    if not file.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="File must be a video")
    
    result = await upload_to_cloudinary(file, folder=f"internify/videos/{current_user['user_id']}", resource_type="video")
    
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error", "Upload failed"))
    
    # Check video duration (max 30 seconds)
    if result.get("duration") and result["duration"] > 30:
        # Delete the uploaded video
        await delete_from_cloudinary(result["public_id"], "video")
        raise HTTPException(status_code=400, detail="Video must be 30 seconds or less")
    
    return result

@api_router.post("/upload/profile-photo")
async def upload_profile_photo(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload and set profile photo"""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    # Delete old photo if exists
    if current_user.get("profile_photo"):
        old_public_id = current_user["profile_photo"].split("/")[-1].split(".")[0]
        await delete_from_cloudinary(f"internify/profiles/{current_user['user_id']}/{old_public_id}")
    
    result = await upload_to_cloudinary(file, folder=f"internify/profiles/{current_user['user_id']}", resource_type="image")
    
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error", "Upload failed"))
    
    await db.users.update_one(
        {"user_id": current_user["user_id"]},
        {"$set": {"profile_photo": result["url"]}}
    )
    
    return {"message": "Profile photo updated", "url": result["url"]}

@api_router.post("/upload/cover-photo")
async def upload_cover_photo(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload and set cover photo"""
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    result = await upload_to_cloudinary(file, folder=f"internify/covers/{current_user['user_id']}", resource_type="image")
    
    if not result["success"]:
        raise HTTPException(status_code=500, detail=result.get("error", "Upload failed"))
    
    await db.users.update_one(
        {"user_id": current_user["user_id"]},
        {"$set": {"cover_photo": result["url"]}}
    )
    
    return {"message": "Cover photo updated", "url": result["url"]}

@api_router.delete("/upload/profile-photo")
async def delete_profile_photo(current_user: dict = Depends(get_current_user)):
    """Delete profile photo"""
    await db.users.update_one(
        {"user_id": current_user["user_id"]},
        {"$set": {"profile_photo": ""}}
    )
    return {"message": "Profile photo deleted"}

@api_router.delete("/upload/cover-photo")
async def delete_cover_photo(current_user: dict = Depends(get_current_user)):
    """Delete cover photo"""
    await db.users.update_one(
        {"user_id": current_user["user_id"]},
        {"$set": {"cover_photo": ""}}
    )
    return {"message": "Cover photo deleted"}

# ============== USER ROUTES ==============

@api_router.get("/users/{user_id}", response_model=UserProfile)
async def get_user(user_id: str, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password": 0, "verification_code": 0, "reset_token": 0, "reset_code": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserProfile(**user)

@api_router.put("/users/profile")
async def update_profile(update: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    update_dict = {k: v for k, v in update.model_dump().items() if v is not None}
    if update_dict:
        await db.users.update_one({"user_id": current_user["user_id"]}, {"$set": update_dict})
    return {"message": "Profile updated successfully"}

@api_router.post("/users/search")
async def search_users_advanced(filters: SearchFilters, current_user: dict = Depends(get_current_user)):
    """Advanced search with filters"""
    query = {}
    
    if filters.query:
        query["$or"] = [
            {"full_name": {"$regex": filters.query, "$options": "i"}},
            {"company_name": {"$regex": filters.query, "$options": "i"}},
            {"bio": {"$regex": filters.query, "$options": "i"}},
            {"speciality": {"$regex": filters.query, "$options": "i"}}
        ]
    
    if filters.location:
        query["$or"] = query.get("$or", []) + [
            {"location": {"$regex": filters.location, "$options": "i"}},
            {"company_location": {"$regex": filters.location, "$options": "i"}}
        ]
    
    if filters.skills:
        query["skills"] = {"$in": filters.skills}
    
    if filters.user_type:
        query["user_type"] = filters.user_type
    
    if filters.university_level:
        query["university_level"] = filters.university_level
    
    if filters.company_size:
        query["company_size"] = filters.company_size
    
    users = await db.users.find(
        query,
        {"_id": 0, "password": 0, "verification_code": 0, "reset_token": 0}
    ).limit(50).to_list(50)
    
    return users

@api_router.get("/users/search/{query}")
async def search_users(query: str, current_user: dict = Depends(get_current_user)):
    users = await db.users.find(
        {"$or": [
            {"full_name": {"$regex": query, "$options": "i"}},
            {"company_name": {"$regex": query, "$options": "i"}}
        ]},
        {"_id": 0, "password": 0, "verification_code": 0}
    ).limit(20).to_list(20)
    return users

# ============== FOLLOW ROUTES ==============

@api_router.post("/follow/{user_id}")
async def follow_user(user_id: str, current_user: dict = Depends(get_current_user)):
    if user_id == current_user["user_id"]:
        raise HTTPException(status_code=400, detail="Cannot follow yourself")
    
    target_user = await db.users.find_one({"user_id": user_id})
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    existing = await db.follows.find_one({
        "follower_id": current_user["user_id"],
        "following_id": user_id
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Already following this user")
    
    follow_doc = {
        "follow_id": str(uuid.uuid4()),
        "follower_id": current_user["user_id"],
        "following_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.follows.insert_one(follow_doc)
    
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"following_count": 1}})
    await db.users.update_one({"user_id": user_id}, {"$inc": {"followers_count": 1}})
    
    notification = {
        "notification_id": str(uuid.uuid4()),
        "user_id": user_id,
        "type": "follow",
        "title": "New Follower",
        "message": f"{current_user['full_name']} started following you",
        "related_id": current_user["user_id"],
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification)
    
    await manager.send_personal_message({
        "type": "notification",
        "data": {k: v for k, v in notification.items() if k != "_id"}
    }, user_id)
    
    return {"message": "Successfully followed user"}

@api_router.delete("/follow/{user_id}")
async def unfollow_user(user_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.follows.delete_one({
        "follower_id": current_user["user_id"],
        "following_id": user_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not following this user")
    
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"following_count": -1}})
    await db.users.update_one({"user_id": user_id}, {"$inc": {"followers_count": -1}})
    
    return {"message": "Successfully unfollowed user"}

@api_router.get("/follow/check/{user_id}")
async def check_follow(user_id: str, current_user: dict = Depends(get_current_user)):
    follow = await db.follows.find_one({
        "follower_id": current_user["user_id"],
        "following_id": user_id
    })
    return {"is_following": follow is not None}

@api_router.get("/followers/{user_id}")
async def get_followers(user_id: str, current_user: dict = Depends(get_current_user)):
    follows = await db.follows.find({"following_id": user_id}, {"_id": 0}).to_list(100)
    follower_ids = [f["follower_id"] for f in follows]
    users = await db.users.find(
        {"user_id": {"$in": follower_ids}},
        {"_id": 0, "password": 0}
    ).to_list(100)
    return users

@api_router.get("/following/{user_id}")
async def get_following(user_id: str, current_user: dict = Depends(get_current_user)):
    follows = await db.follows.find({"follower_id": user_id}, {"_id": 0}).to_list(100)
    following_ids = [f["following_id"] for f in follows]
    users = await db.users.find(
        {"user_id": {"$in": following_ids}},
        {"_id": 0, "password": 0}
    ).to_list(100)
    return users

# ============== POST ROUTES ==============

@api_router.post("/posts")
async def create_post(post: PostCreate, current_user: dict = Depends(get_current_user)):
    post_id = str(uuid.uuid4())
    
    # Extract tagged users from content
    mentioned_usernames = extract_tagged_users(post.content)
    tagged_users_data = await resolve_tagged_users(mentioned_usernames)
    tagged_user_ids = [u["user_id"] for u in tagged_users_data] + (post.tagged_users or [])
    
    post_doc = {
        "post_id": post_id,
        "user_id": current_user["user_id"],
        "content": post.content,
        "media_urls": post.media_urls,
        "media_types": post.media_types or [],
        "is_internship": post.is_internship,
        "internship_id": post.internship_id,
        "tagged_users": list(set(tagged_user_ids)),
        "original_post_id": None,
        "likes_count": 0,
        "comments_count": 0,
        "shares_count": 0,
        "reposts_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.posts.insert_one(post_doc)
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"posts_count": 1}})
    
    # Notify tagged users
    for user_id in tagged_user_ids:
        if user_id != current_user["user_id"]:
            notification = {
                "notification_id": str(uuid.uuid4()),
                "user_id": user_id,
                "type": "tag",
                "title": "You were tagged",
                "message": f"{current_user['full_name']} tagged you in a post",
                "related_id": post_id,
                "is_read": False,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.notifications.insert_one(notification)
            await manager.send_personal_message({"type": "notification", "data": notification}, user_id)
    
    return {"message": "Post created successfully", "post_id": post_id}

async def enrich_post(post: dict, current_user_id: str) -> dict:
    """Enrich post with user info, likes, reposts, and original post data"""
    user = await db.users.find_one({"user_id": post["user_id"]}, {"_id": 0})
    if not user:
        return None
    
    # Check if liked/reposted by current user
    is_liked = await db.likes.find_one({"post_id": post["post_id"], "user_id": current_user_id}) is not None
    is_reposted = await db.reposts.find_one({"post_id": post["post_id"], "user_id": current_user_id}) is not None
    
    # Get tagged users info
    tagged_users = []
    for uid in post.get("tagged_users", []):
        tagged_user = await db.users.find_one({"user_id": uid}, {"_id": 0, "user_id": 1, "full_name": 1, "profile_photo": 1})
        if tagged_user:
            tagged_users.append(tagged_user)
    
    # Get original post if this is a repost
    original_post = None
    if post.get("original_post_id"):
        orig = await db.posts.find_one({"post_id": post["original_post_id"]}, {"_id": 0})
        if orig:
            orig_user = await db.users.find_one({"user_id": orig["user_id"]}, {"_id": 0})
            if orig_user:
                original_post = {
                    "post_id": orig["post_id"],
                    "user_id": orig["user_id"],
                    "user_name": orig_user["full_name"],
                    "user_photo": orig_user.get("profile_photo", ""),
                    "content": orig["content"],
                    "media_urls": orig.get("media_urls", []),
                    "created_at": orig["created_at"]
                }
    
    return {
        "post_id": post["post_id"],
        "user_id": post["user_id"],
        "user_name": user["full_name"],
        "user_photo": user.get("profile_photo", ""),
        "user_type": user["user_type"],
        "content": post["content"],
        "media_urls": post.get("media_urls", []),
        "media_types": post.get("media_types", []),
        "is_internship": post.get("is_internship", False),
        "internship_id": post.get("internship_id"),
        "likes_count": post.get("likes_count", 0),
        "comments_count": post.get("comments_count", 0),
        "shares_count": post.get("shares_count", 0),
        "reposts_count": post.get("reposts_count", 0),
        "is_liked": is_liked,
        "is_reposted": is_reposted,
        "tagged_users": tagged_users,
        "original_post": original_post,
        "created_at": post["created_at"]
    }

@api_router.get("/posts/feed")
async def get_feed(skip: int = 0, limit: int = 20, current_user: dict = Depends(get_current_user)):
    follows = await db.follows.find({"follower_id": current_user["user_id"]}, {"_id": 0}).to_list(1000)
    following_ids = [f["following_id"] for f in follows]
    following_ids.append(current_user["user_id"])
    
    posts = await db.posts.find(
        {"user_id": {"$in": following_ids}},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for post in posts:
        enriched = await enrich_post(post, current_user["user_id"])
        if enriched:
            result.append(enriched)
    
    return result

@api_router.get("/posts/explore")
async def get_explore_posts(skip: int = 0, limit: int = 20, current_user: dict = Depends(get_current_user)):
    posts = await db.posts.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for post in posts:
        enriched = await enrich_post(post, current_user["user_id"])
        if enriched:
            result.append(enriched)
    
    return result

@api_router.get("/posts/user/{user_id}")
async def get_user_posts(user_id: str, skip: int = 0, limit: int = 20, current_user: dict = Depends(get_current_user)):
    posts = await db.posts.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for post in posts:
        enriched = await enrich_post(post, current_user["user_id"])
        if enriched:
            result.append(enriched)
    
    return result

@api_router.get("/posts/{post_id}")
async def get_post(post_id: str, current_user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"post_id": post_id}, {"_id": 0})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    enriched = await enrich_post(post, current_user["user_id"])
    return enriched

@api_router.delete("/posts/{post_id}")
async def delete_post(post_id: str, current_user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"post_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    if post["user_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.posts.delete_one({"post_id": post_id})
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"posts_count": -1}})
    await db.likes.delete_many({"post_id": post_id})
    await db.comments.delete_many({"post_id": post_id})
    
    return {"message": "Post deleted successfully"}

# ============== LIKE ROUTES ==============

@api_router.post("/posts/{post_id}/like")
async def like_post(post_id: str, current_user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"post_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    existing = await db.likes.find_one({"post_id": post_id, "user_id": current_user["user_id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already liked")
    
    like_doc = {
        "like_id": str(uuid.uuid4()),
        "post_id": post_id,
        "user_id": current_user["user_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.likes.insert_one(like_doc)
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"likes_count": 1}})
    
    if post["user_id"] != current_user["user_id"]:
        notification = {
            "notification_id": str(uuid.uuid4()),
            "user_id": post["user_id"],
            "type": "like",
            "title": "New Like",
            "message": f"{current_user['full_name']} liked your post",
            "related_id": post_id,
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
        await manager.send_personal_message({"type": "notification", "data": notification}, post["user_id"])
    
    return {"message": "Post liked successfully"}

@api_router.delete("/posts/{post_id}/like")
async def unlike_post(post_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.likes.delete_one({"post_id": post_id, "user_id": current_user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not liked")
    
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"likes_count": -1}})
    return {"message": "Post unliked successfully"}

# ============== COMMENT ROUTES (with likes and replies) ==============

@api_router.post("/posts/{post_id}/comments")
async def create_comment(post_id: str, comment: CommentCreate, current_user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"post_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Check if replying to a comment
    if comment.parent_comment_id:
        parent = await db.comments.find_one({"comment_id": comment.parent_comment_id})
        if not parent:
            raise HTTPException(status_code=404, detail="Parent comment not found")
    
    comment_id = str(uuid.uuid4())
    comment_doc = {
        "comment_id": comment_id,
        "post_id": post_id,
        "user_id": current_user["user_id"],
        "content": comment.content,
        "parent_comment_id": comment.parent_comment_id,
        "likes_count": 0,
        "replies_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.comments.insert_one(comment_doc)
    
    # Update counts
    if comment.parent_comment_id:
        await db.comments.update_one({"comment_id": comment.parent_comment_id}, {"$inc": {"replies_count": 1}})
    else:
        await db.posts.update_one({"post_id": post_id}, {"$inc": {"comments_count": 1}})
    
    # Notify post owner or parent comment owner
    notify_user_id = None
    if comment.parent_comment_id:
        parent = await db.comments.find_one({"comment_id": comment.parent_comment_id})
        if parent and parent["user_id"] != current_user["user_id"]:
            notify_user_id = parent["user_id"]
            msg = f"{current_user['full_name']} replied to your comment"
    elif post["user_id"] != current_user["user_id"]:
        notify_user_id = post["user_id"]
        msg = f"{current_user['full_name']} commented on your post"
    
    if notify_user_id:
        notification = {
            "notification_id": str(uuid.uuid4()),
            "user_id": notify_user_id,
            "type": "comment",
            "title": "New Comment",
            "message": msg,
            "related_id": post_id,
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
        await manager.send_personal_message({"type": "notification", "data": notification}, notify_user_id)
    
    return {"message": "Comment created successfully", "comment_id": comment_id}

@api_router.get("/posts/{post_id}/comments")
async def get_comments(post_id: str, current_user: dict = Depends(get_current_user)):
    # Get top-level comments
    comments = await db.comments.find(
        {"post_id": post_id, "parent_comment_id": None}, 
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    result = []
    for comment in comments:
        user = await db.users.find_one({"user_id": comment["user_id"]}, {"_id": 0})
        is_liked = await db.comment_likes.find_one({
            "comment_id": comment["comment_id"], 
            "user_id": current_user["user_id"]
        }) is not None
        
        if user:
            result.append({
                "comment_id": comment["comment_id"],
                "post_id": comment["post_id"],
                "user_id": comment["user_id"],
                "user_name": user["full_name"],
                "user_photo": user.get("profile_photo", ""),
                "content": comment["content"],
                "parent_comment_id": comment.get("parent_comment_id"),
                "likes_count": comment.get("likes_count", 0),
                "replies_count": comment.get("replies_count", 0),
                "is_liked": is_liked,
                "created_at": comment["created_at"]
            })
    
    return result

@api_router.get("/comments/{comment_id}/replies")
async def get_comment_replies(comment_id: str, current_user: dict = Depends(get_current_user)):
    """Get replies to a comment"""
    replies = await db.comments.find(
        {"parent_comment_id": comment_id}, 
        {"_id": 0}
    ).sort("created_at", 1).to_list(50)
    
    result = []
    for reply in replies:
        user = await db.users.find_one({"user_id": reply["user_id"]}, {"_id": 0})
        is_liked = await db.comment_likes.find_one({
            "comment_id": reply["comment_id"], 
            "user_id": current_user["user_id"]
        }) is not None
        
        if user:
            result.append({
                "comment_id": reply["comment_id"],
                "post_id": reply["post_id"],
                "user_id": reply["user_id"],
                "user_name": user["full_name"],
                "user_photo": user.get("profile_photo", ""),
                "content": reply["content"],
                "parent_comment_id": reply.get("parent_comment_id"),
                "likes_count": reply.get("likes_count", 0),
                "replies_count": reply.get("replies_count", 0),
                "is_liked": is_liked,
                "created_at": reply["created_at"]
            })
    
    return result

@api_router.post("/comments/{comment_id}/like")
async def like_comment(comment_id: str, current_user: dict = Depends(get_current_user)):
    """Like a comment"""
    comment = await db.comments.find_one({"comment_id": comment_id})
    if not comment:
        raise HTTPException(status_code=404, detail="Comment not found")
    
    existing = await db.comment_likes.find_one({
        "comment_id": comment_id, 
        "user_id": current_user["user_id"]
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already liked")
    
    await db.comment_likes.insert_one({
        "like_id": str(uuid.uuid4()),
        "comment_id": comment_id,
        "user_id": current_user["user_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    await db.comments.update_one({"comment_id": comment_id}, {"$inc": {"likes_count": 1}})
    
    return {"message": "Comment liked"}

@api_router.delete("/comments/{comment_id}/like")
async def unlike_comment(comment_id: str, current_user: dict = Depends(get_current_user)):
    """Unlike a comment"""
    result = await db.comment_likes.delete_one({
        "comment_id": comment_id, 
        "user_id": current_user["user_id"]
    })
    if result.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not liked")
    
    await db.comments.update_one({"comment_id": comment_id}, {"$inc": {"likes_count": -1}})
    return {"message": "Comment unliked"}

# ============== SHARE/REPOST ROUTES ==============

@api_router.post("/posts/{post_id}/share")
async def share_post(post_id: str, current_user: dict = Depends(get_current_user)):
    post = await db.posts.find_one({"post_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"shares_count": 1}})
    return {"message": "Post shared successfully"}

@api_router.post("/posts/{post_id}/share-to-user")
async def share_post_to_user(post_id: str, receiver_id: str = Body(..., embed=True), current_user: dict = Depends(get_current_user)):
    """Share a post to another user's inbox"""
    post = await db.posts.find_one({"post_id": post_id})
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    receiver = await db.users.find_one({"user_id": receiver_id})
    if not receiver:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create message with shared post
    participants = sorted([current_user["user_id"], receiver_id])
    conversation_id = f"{participants[0]}_{participants[1]}"
    
    msg_id = str(uuid.uuid4())
    msg_doc = {
        "message_id": msg_id,
        "conversation_id": conversation_id,
        "sender_id": current_user["user_id"],
        "receiver_id": receiver_id,
        "content": "Shared a post with you",
        "shared_post_id": post_id,
        "is_read": False,
        "is_delivered": manager.is_online(receiver_id),
        "read_at": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(msg_doc)
    
    # Update conversation
    await db.conversations.update_one(
        {"conversation_id": conversation_id},
        {
            "$set": {
                "last_message": "Shared a post",
                "last_message_time": msg_doc["created_at"],
                "participants": participants
            },
            "$inc": {f"unread_{receiver_id}": 1}
        },
        upsert=True
    )
    
    # Get post data for real-time notification
    post_user = await db.users.find_one({"user_id": post["user_id"]}, {"_id": 0})
    shared_post = {
        "post_id": post["post_id"],
        "user_name": post_user["full_name"] if post_user else "Unknown",
        "content": post["content"][:100],
        "media_urls": post.get("media_urls", [])
    }
    
    await manager.send_personal_message({
        "type": "message",
        "data": {
            "message_id": msg_id,
            "conversation_id": conversation_id,
            "sender_id": current_user["user_id"],
            "sender_name": current_user["full_name"],
            "sender_photo": current_user.get("profile_photo", ""),
            "content": "Shared a post with you",
            "shared_post": shared_post,
            "created_at": msg_doc["created_at"]
        }
    }, receiver_id)
    
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"shares_count": 1}})
    
    return {"message": "Post shared to user"}

@api_router.post("/posts/{post_id}/repost")
async def repost_post(post_id: str, current_user: dict = Depends(get_current_user)):
    """Repost a post (shows on your profile with original poster visible)"""
    original_post = await db.posts.find_one({"post_id": post_id})
    if not original_post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    existing = await db.reposts.find_one({"post_id": post_id, "user_id": current_user["user_id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already reposted")
    
    # Create repost record
    repost_doc = {
        "repost_id": str(uuid.uuid4()),
        "post_id": post_id,
        "user_id": current_user["user_id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reposts.insert_one(repost_doc)
    
    # Create a new post that references the original
    new_post_id = str(uuid.uuid4())
    new_post_doc = {
        "post_id": new_post_id,
        "user_id": current_user["user_id"],
        "content": "",
        "media_urls": [],
        "media_types": [],
        "is_internship": False,
        "internship_id": None,
        "tagged_users": [],
        "original_post_id": post_id,  # Reference to original
        "likes_count": 0,
        "comments_count": 0,
        "shares_count": 0,
        "reposts_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.posts.insert_one(new_post_doc)
    
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"reposts_count": 1}})
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"posts_count": 1}})
    
    # Notify original poster
    if original_post["user_id"] != current_user["user_id"]:
        notification = {
            "notification_id": str(uuid.uuid4()),
            "user_id": original_post["user_id"],
            "type": "repost",
            "title": "New Repost",
            "message": f"{current_user['full_name']} reposted your post",
            "related_id": post_id,
            "is_read": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.notifications.insert_one(notification)
        await manager.send_personal_message({"type": "notification", "data": notification}, original_post["user_id"])
    
    return {"message": "Post reposted successfully", "new_post_id": new_post_id}

@api_router.delete("/posts/{post_id}/repost")
async def unrepost_post(post_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.reposts.delete_one({"post_id": post_id, "user_id": current_user["user_id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not reposted")
    
    # Delete the repost post
    await db.posts.delete_one({"original_post_id": post_id, "user_id": current_user["user_id"]})
    await db.posts.update_one({"post_id": post_id}, {"$inc": {"reposts_count": -1}})
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"posts_count": -1}})
    
    return {"message": "Repost removed successfully"}

# ============== INTERNSHIP ROUTES ==============

@api_router.post("/internships")
async def create_internship(internship: InternshipCreate, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "business":
        raise HTTPException(status_code=403, detail="Only business accounts can create internships")
    
    internship_id = str(uuid.uuid4())
    internship_doc = {
        "internship_id": internship_id,
        "business_id": current_user["user_id"],
        "title": internship.title,
        "description": internship.description,
        "requirements": internship.requirements,
        "location": internship.location,
        "duration": internship.duration,
        "stipend": internship.stipend,
        "deadline": internship.deadline,
        "skills_required": internship.skills_required,
        "applications_count": 0,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.internships.insert_one(internship_doc)
    
    # Create a post for this internship
    post_doc = {
        "post_id": str(uuid.uuid4()),
        "user_id": current_user["user_id"],
        "content": f"🎯 New Internship Opportunity!\n\n**{internship.title}**\n\n{internship.description[:200]}...\n\n📍 {internship.location}\n⏰ {internship.duration}\n💰 {internship.stipend or 'Unpaid'}\n\nApply now!",
        "media_urls": [],
        "media_types": [],
        "is_internship": True,
        "internship_id": internship_id,
        "tagged_users": [],
        "original_post_id": None,
        "likes_count": 0,
        "comments_count": 0,
        "shares_count": 0,
        "reposts_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.posts.insert_one(post_doc)
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"posts_count": 1}})
    
    return {"message": "Internship created successfully", "internship_id": internship_id}

@api_router.get("/internships")
async def get_internships(skip: int = 0, limit: int = 20, current_user: dict = Depends(get_current_user)):
    internships = await db.internships.find({"is_active": True}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for intern in internships:
        business = await db.users.find_one({"user_id": intern["business_id"]}, {"_id": 0})
        if business:
            result.append(InternshipResponse(
                internship_id=intern["internship_id"],
                business_id=intern["business_id"],
                business_name=business.get("company_name") or business["full_name"],
                business_photo=business.get("profile_photo", ""),
                title=intern["title"],
                description=intern["description"],
                requirements=intern.get("requirements", []),
                location=intern["location"],
                duration=intern["duration"],
                stipend=intern.get("stipend", ""),
                deadline=intern["deadline"],
                skills_required=intern.get("skills_required", []),
                applications_count=intern.get("applications_count", 0),
                is_active=intern["is_active"],
                created_at=intern["created_at"]
            ))
    
    return result

@api_router.post("/internships/search")
async def search_internships(filters: SearchFilters, current_user: dict = Depends(get_current_user)):
    """Advanced internship search"""
    query = {"is_active": True}
    
    if filters.query:
        query["$or"] = [
            {"title": {"$regex": filters.query, "$options": "i"}},
            {"description": {"$regex": filters.query, "$options": "i"}}
        ]
    
    if filters.location:
        query["location"] = {"$regex": filters.location, "$options": "i"}
    
    if filters.skills:
        query["skills_required"] = {"$in": filters.skills}
    
    internships = await db.internships.find(query, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    
    result = []
    for intern in internships:
        business = await db.users.find_one({"user_id": intern["business_id"]}, {"_id": 0})
        if business:
            result.append({
                **intern,
                "business_name": business.get("company_name") or business["full_name"],
                "business_photo": business.get("profile_photo", "")
            })
    
    return result

@api_router.get("/internships/{internship_id}")
async def get_internship(internship_id: str, current_user: dict = Depends(get_current_user)):
    intern = await db.internships.find_one({"internship_id": internship_id}, {"_id": 0})
    if not intern:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    business = await db.users.find_one({"user_id": intern["business_id"]}, {"_id": 0})
    
    return InternshipResponse(
        internship_id=intern["internship_id"],
        business_id=intern["business_id"],
        business_name=business.get("company_name") or business["full_name"] if business else "Unknown",
        business_photo=business.get("profile_photo", "") if business else "",
        title=intern["title"],
        description=intern["description"],
        requirements=intern.get("requirements", []),
        location=intern["location"],
        duration=intern["duration"],
        stipend=intern.get("stipend", ""),
        deadline=intern["deadline"],
        skills_required=intern.get("skills_required", []),
        applications_count=intern.get("applications_count", 0),
        is_active=intern["is_active"],
        created_at=intern["created_at"]
    )

@api_router.get("/internships/business/mine")
async def get_my_internships(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "business":
        raise HTTPException(status_code=403, detail="Only business accounts can view their internships")
    
    internships = await db.internships.find({"business_id": current_user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    result = []
    for intern in internships:
        result.append(InternshipResponse(
            internship_id=intern["internship_id"],
            business_id=intern["business_id"],
            business_name=current_user.get("company_name") or current_user["full_name"],
            business_photo=current_user.get("profile_photo", ""),
            title=intern["title"],
            description=intern["description"],
            requirements=intern.get("requirements", []),
            location=intern["location"],
            duration=intern["duration"],
            stipend=intern.get("stipend", ""),
            deadline=intern["deadline"],
            skills_required=intern.get("skills_required", []),
            applications_count=intern.get("applications_count", 0),
            is_active=intern["is_active"],
            created_at=intern["created_at"]
        ))
    
    return result

# ============== APPLICATION ROUTES ==============

@api_router.post("/applications")
async def create_application(application: ApplicationCreate, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "student":
        raise HTTPException(status_code=403, detail="Only students can apply for internships")
    
    intern = await db.internships.find_one({"internship_id": application.internship_id})
    if not intern:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    existing = await db.applications.find_one({
        "internship_id": application.internship_id,
        "student_id": current_user["user_id"]
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already applied for this internship")
    
    app_id = str(uuid.uuid4())
    app_doc = {
        "application_id": app_id,
        "internship_id": application.internship_id,
        "student_id": current_user["user_id"],
        "cover_letter": application.cover_letter,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.applications.insert_one(app_doc)
    await db.internships.update_one({"internship_id": application.internship_id}, {"$inc": {"applications_count": 1}})
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$inc": {"internships_applied": 1}})
    await db.users.update_one({"user_id": intern["business_id"]}, {"$inc": {"candidates_count": 1}})
    
    notification = {
        "notification_id": str(uuid.uuid4()),
        "user_id": intern["business_id"],
        "type": "application",
        "title": "New Application",
        "message": f"{current_user['full_name']} applied for {intern['title']}",
        "related_id": app_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification)
    await manager.send_personal_message({"type": "notification", "data": notification}, intern["business_id"])
    
    return {"message": "Application submitted successfully", "application_id": app_id}

@api_router.get("/applications/student")
async def get_student_applications(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "student":
        raise HTTPException(status_code=403, detail="Only students can view their applications")
    
    applications = await db.applications.find({"student_id": current_user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    result = []
    for app in applications:
        intern = await db.internships.find_one({"internship_id": app["internship_id"]}, {"_id": 0})
        if intern:
            result.append(ApplicationResponse(
                application_id=app["application_id"],
                internship_id=app["internship_id"],
                internship_title=intern["title"],
                student_id=app["student_id"],
                student_name=current_user["full_name"],
                student_photo=current_user.get("profile_photo", ""),
                student_email=current_user["email"],
                cover_letter=app.get("cover_letter", ""),
                status=app["status"],
                created_at=app["created_at"]
            ))
    
    return result

@api_router.get("/applications/business/{internship_id}")
async def get_internship_applications(internship_id: str, current_user: dict = Depends(get_current_user)):
    intern = await db.internships.find_one({"internship_id": internship_id})
    if not intern:
        raise HTTPException(status_code=404, detail="Internship not found")
    
    if intern["business_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    applications = await db.applications.find({"internship_id": internship_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    result = []
    for app in applications:
        student = await db.users.find_one({"user_id": app["student_id"]}, {"_id": 0})
        if student:
            result.append(ApplicationResponse(
                application_id=app["application_id"],
                internship_id=app["internship_id"],
                internship_title=intern["title"],
                student_id=app["student_id"],
                student_name=student["full_name"],
                student_photo=student.get("profile_photo", ""),
                student_email=student["email"],
                cover_letter=app.get("cover_letter", ""),
                status=app["status"],
                created_at=app["created_at"]
            ))
    
    return result

@api_router.put("/applications/{application_id}/status")
async def update_application_status(application_id: str, status: str = Body(..., embed=True), current_user: dict = Depends(get_current_user)):
    if status not in ["accepted", "declined"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    app = await db.applications.find_one({"application_id": application_id})
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    intern = await db.internships.find_one({"internship_id": app["internship_id"]})
    if not intern or intern["business_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.applications.update_one({"application_id": application_id}, {"$set": {"status": status}})
    
    notification = {
        "notification_id": str(uuid.uuid4()),
        "user_id": app["student_id"],
        "type": "application_status",
        "title": f"Application {status.capitalize()}",
        "message": f"Your application for {intern['title']} has been {status}",
        "related_id": application_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification)
    await manager.send_personal_message({"type": "notification", "data": notification}, app["student_id"])
    
    return {"message": f"Application {status} successfully"}

# ============== MESSAGING ROUTES (with read receipts) ==============

@api_router.post("/messages")
async def send_message(message: MessageCreate, current_user: dict = Depends(get_current_user)):
    # Check if users follow each other (for non-shared posts)
    if not message.shared_post_id:
        follow1 = await db.follows.find_one({"follower_id": current_user["user_id"], "following_id": message.receiver_id})
        follow2 = await db.follows.find_one({"follower_id": message.receiver_id, "following_id": current_user["user_id"]})
        
        if not (follow1 and follow2):
            raise HTTPException(status_code=403, detail="You can only message users who follow you and whom you follow")
    
    participants = sorted([current_user["user_id"], message.receiver_id])
    conversation_id = f"{participants[0]}_{participants[1]}"
    
    is_receiver_online = manager.is_online(message.receiver_id)
    
    msg_id = str(uuid.uuid4())
    msg_doc = {
        "message_id": msg_id,
        "conversation_id": conversation_id,
        "sender_id": current_user["user_id"],
        "receiver_id": message.receiver_id,
        "content": message.content,
        "shared_post_id": message.shared_post_id,
        "is_read": False,
        "is_delivered": is_receiver_online,
        "read_at": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.messages.insert_one(msg_doc)
    
    await db.conversations.update_one(
        {"conversation_id": conversation_id},
        {
            "$set": {
                "last_message": message.content,
                "last_message_time": msg_doc["created_at"],
                "participants": participants
            },
            "$inc": {f"unread_{message.receiver_id}": 1}
        },
        upsert=True
    )
    
    # Get shared post data if any
    shared_post = None
    if message.shared_post_id:
        post = await db.posts.find_one({"post_id": message.shared_post_id}, {"_id": 0})
        if post:
            post_user = await db.users.find_one({"user_id": post["user_id"]}, {"_id": 0})
            shared_post = {
                "post_id": post["post_id"],
                "user_name": post_user["full_name"] if post_user else "Unknown",
                "content": post["content"][:100],
                "media_urls": post.get("media_urls", [])
            }
    
    await manager.send_personal_message({
        "type": "message",
        "data": {
            "message_id": msg_id,
            "conversation_id": conversation_id,
            "sender_id": current_user["user_id"],
            "sender_name": current_user["full_name"],
            "sender_photo": current_user.get("profile_photo", ""),
            "content": message.content,
            "shared_post": shared_post,
            "is_delivered": True,
            "created_at": msg_doc["created_at"]
        }
    }, message.receiver_id)
    
    # Send delivery receipt to sender
    if is_receiver_online:
        await manager.send_personal_message({
            "type": "delivery_receipt",
            "message_id": msg_id,
            "status": "delivered"
        }, current_user["user_id"])
    
    return {"message": "Message sent successfully", "message_id": msg_id}

@api_router.get("/messages/conversations")
async def get_conversations(current_user: dict = Depends(get_current_user)):
    conversations = await db.conversations.find(
        {"participants": current_user["user_id"]},
        {"_id": 0}
    ).sort("last_message_time", -1).to_list(50)
    
    result = []
    for conv in conversations:
        other_id = [p for p in conv["participants"] if p != current_user["user_id"]][0]
        other_user = await db.users.find_one({"user_id": other_id}, {"_id": 0})
        if other_user:
            result.append({
                "conversation_id": conv["conversation_id"],
                "participant_id": other_id,
                "participant_name": other_user["full_name"],
                "participant_photo": other_user.get("profile_photo", ""),
                "is_online": manager.is_online(other_id),
                "last_message": conv.get("last_message", ""),
                "last_message_time": conv.get("last_message_time", ""),
                "unread_count": conv.get(f"unread_{current_user['user_id']}", 0)
            })
    
    return result

@api_router.get("/messages/{conversation_id}")
async def get_messages(conversation_id: str, current_user: dict = Depends(get_current_user)):
    # Mark messages as read and update read_at timestamp
    now = datetime.now(timezone.utc).isoformat()
    await db.messages.update_many(
        {"conversation_id": conversation_id, "receiver_id": current_user["user_id"], "is_read": False},
        {"$set": {"is_read": True, "read_at": now}}
    )
    await db.conversations.update_one(
        {"conversation_id": conversation_id},
        {"$set": {f"unread_{current_user['user_id']}": 0}}
    )
    
    # Send read receipts to sender
    unread_messages = await db.messages.find({
        "conversation_id": conversation_id,
        "receiver_id": current_user["user_id"]
    }, {"_id": 0, "message_id": 1, "sender_id": 1}).to_list(100)
    
    for msg in unread_messages:
        await manager.send_personal_message({
            "type": "read_receipt",
            "message_id": msg["message_id"],
            "read_at": now
        }, msg["sender_id"])
    
    messages = await db.messages.find({"conversation_id": conversation_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    
    result = []
    for msg in messages:
        sender = await db.users.find_one({"user_id": msg["sender_id"]}, {"_id": 0})
        
        # Get shared post if any
        shared_post = None
        if msg.get("shared_post_id"):
            post = await db.posts.find_one({"post_id": msg["shared_post_id"]}, {"_id": 0})
            if post:
                post_user = await db.users.find_one({"user_id": post["user_id"]}, {"_id": 0})
                shared_post = {
                    "post_id": post["post_id"],
                    "user_name": post_user["full_name"] if post_user else "Unknown",
                    "content": post["content"][:100],
                    "media_urls": post.get("media_urls", [])
                }
        
        if sender:
            result.append({
                "message_id": msg["message_id"],
                "conversation_id": msg["conversation_id"],
                "sender_id": msg["sender_id"],
                "sender_name": sender["full_name"],
                "sender_photo": sender.get("profile_photo", ""),
                "receiver_id": msg["receiver_id"],
                "content": msg["content"],
                "shared_post": shared_post,
                "is_read": msg["is_read"],
                "is_delivered": msg.get("is_delivered", True),
                "read_at": msg.get("read_at"),
                "created_at": msg["created_at"]
            })
    
    return result

@api_router.get("/users/{user_id}/online-status")
async def get_user_online_status(user_id: str, current_user: dict = Depends(get_current_user)):
    """Check if a user is online"""
    return {"user_id": user_id, "is_online": manager.is_online(user_id)}

# ============== NOTIFICATION ROUTES ==============

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    
    return [NotificationResponse(**n) for n in notifications]

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"notification_id": notification_id, "user_id": current_user["user_id"]},
        {"$set": {"is_read": True}}
    )
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": current_user["user_id"]},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    count = await db.notifications.count_documents({"user_id": current_user["user_id"], "is_read": False})
    return {"unread_count": count}

# ============== PAYMENT ROUTES (MOCK MTN MOMO) ==============

@api_router.post("/payments/premium")
async def process_premium_payment(payment: PaymentCreate, current_user: dict = Depends(get_current_user)):
    if not payment.phone_number.startswith("6"):
        raise HTTPException(status_code=400, detail="Invalid Cameroon phone number")
    
    if len(payment.phone_number) != 9:
        raise HTTPException(status_code=400, detail="Phone number must be 9 digits")
    
    await asyncio.sleep(2)
    
    payment_id = str(uuid.uuid4())
    payment_doc = {
        "payment_id": payment_id,
        "user_id": current_user["user_id"],
        "phone_number": payment.phone_number,
        "amount": payment.amount,
        "currency": "XAF",
        "status": "successful",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payments.insert_one(payment_doc)
    
    await db.users.update_one({"user_id": current_user["user_id"]}, {"$set": {"is_premium": True}})
    
    return {
        "message": "Payment successful! You now have access to AI recommendations.",
        "payment_id": payment_id,
        "status": "successful"
    }

# ============== AI RECOMMENDATIONS ==============

@api_router.get("/recommendations")
async def get_ai_recommendations(current_user: dict = Depends(get_current_user)):
    if not current_user.get("is_premium"):
        raise HTTPException(status_code=403, detail="Premium subscription required for AI recommendations")
    
    if current_user["user_type"] != "student":
        raise HTTPException(status_code=400, detail="Recommendations are for students only")
    
    internships = await db.internships.find({"is_active": True}, {"_id": 0}).to_list(50)
    
    if not internships:
        return {"recommendations": [], "message": "No internships available"}
    
    applied = await db.applications.find({"student_id": current_user["user_id"]}, {"_id": 0}).to_list(100)
    applied_ids = {a["internship_id"] for a in applied}
    
    available = [i for i in internships if i["internship_id"] not in applied_ids]
    
    if not available:
        return {"recommendations": [], "message": "You have applied to all available internships"}
    
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        api_key = os.environ.get('EMERGENT_LLM_KEY', '')
        
        chat = LlmChat(
            api_key=api_key,
            session_id=f"recommendations_{current_user['user_id']}_{datetime.now().timestamp()}",
            system_message="You are an AI career advisor. Analyze the student profile and available internships to rank them by relevance. Consider skills match, location proximity, and specialization alignment. Return a JSON array of internship_ids in order of relevance, nothing else."
        ).with_model("openai", "gpt-4o")
        
        profile_info = f"""
        Student Profile:
        - Name: {current_user.get('full_name', 'Unknown')}
        - Skills: {', '.join(current_user.get('skills', [])) or 'Not specified'}
        - School: {current_user.get('school', 'Not specified')}
        - Level: {current_user.get('university_level', 'Not specified')}
        - Speciality: {current_user.get('speciality', 'Not specified')}
        - Location: {current_user.get('location', 'Not specified')}
        - Bio: {current_user.get('bio', 'Not specified')}
        """
        
        internships_info = "\n\nAvailable Internships:\n"
        for i in available[:15]:
            internships_info += f"""
            - ID: {i['internship_id']}
              Title: {i['title']}
              Location: {i['location']}
              Skills Required: {', '.join(i.get('skills_required', []))}
              Description: {i['description'][:150]}
            """
        
        prompt = f"{profile_info}{internships_info}\n\nRank these internships by relevance to the student. Return only a JSON array of internship_ids in order of relevance, nothing else."
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        try:
            # Clean response
            response = response.strip()
            if response.startswith("```"):
                response = response.split("```")[1]
                if response.startswith("json"):
                    response = response[4:]
            response = response.strip()
            
            ranked_ids = json.loads(response)
            if isinstance(ranked_ids, list):
                recommendations = []
                for iid in ranked_ids[:10]:
                    intern = next((i for i in available if i["internship_id"] == iid), None)
                    if intern:
                        business = await db.users.find_one({"user_id": intern["business_id"]}, {"_id": 0})
                        recommendations.append({
                            **intern,
                            "business_name": business.get("company_name") or business["full_name"] if business else "Unknown",
                            "business_photo": business.get("profile_photo", "") if business else ""
                        })
                return {"recommendations": recommendations, "ai_powered": True}
        except json.JSONDecodeError:
            pass
            
    except Exception as e:
        logger.error(f"AI recommendation error: {e}")
    
    # Fallback: Simple matching
    scored = []
    user_skills = set(s.lower() for s in current_user.get("skills", []))
    user_location = current_user.get("location", "").lower()
    user_speciality = current_user.get("speciality", "").lower()
    
    for intern in available:
        score = 0
        intern_skills = set(s.lower() for s in intern.get("skills_required", []))
        matching_skills = user_skills.intersection(intern_skills)
        score += len(matching_skills) * 10
        
        if user_location and user_location in intern.get("location", "").lower():
            score += 20
        
        if user_speciality and user_speciality in intern.get("title", "").lower():
            score += 15
        
        scored.append((score, intern))
    
    scored.sort(key=lambda x: x[0], reverse=True)
    
    recommendations = []
    for _, intern in scored[:10]:
        business = await db.users.find_one({"user_id": intern["business_id"]}, {"_id": 0})
        recommendations.append({
            **intern,
            "business_name": business.get("company_name") or business["full_name"] if business else "Unknown",
            "business_photo": business.get("profile_photo", "") if business else ""
        })
    
    return {"recommendations": recommendations, "ai_powered": False}

# ============== WEBSOCKET ==============

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, token: str = Query(...)):
    verified_user_id = verify_token(token)
    if not verified_user_id or verified_user_id != user_id:
        await websocket.close(code=4001)
        return
    
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        manager.disconnect(user_id)

# ============== ROOT ==============

@api_router.get("/")
async def root():
    return {"message": "Internify CM API", "version": "2.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
