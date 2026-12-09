# Internify CM - Product Requirements Document

## Overview
**Internify CM** is a social media platform connecting students with internship opportunities in Cameroon. It features LinkedIn-style social networking combined with a job board for internships.

## Problem Statement
Internify CM is a platform where students and youths can find and apply for internships. It's a social media platform like LinkedIn where all users can follow each other, view profiles, like/comment/share/repost posts, receive real-time notifications and messaging. Business accounts post internships, students apply for them.

## User Personas

### Student Users
- University students seeking internship opportunities
- Recent graduates looking for entry-level positions
- Young professionals building their network

### Business Users
- HR managers posting internship openings
- Company recruiters screening candidates
- Business owners seeking interns

## Core Requirements (Static)

### Authentication
- [x] Email/password registration (Student & Business accounts)
- [x] Email verification with 6-character code
- [x] JWT-based authentication
- [x] Login/logout functionality

### Social Features
- [x] User profiles with cover/profile photos
- [x] Follow/unfollow system
- [x] Feed with posts from followed users
- [x] Create/delete posts
- [x] Like, comment, share, repost functionality
- [x] Real-time notifications via WebSocket
- [x] Direct messaging between mutual followers

### Internship Features
- [x] Business accounts can post internships
- [x] Students can browse and apply for internships
- [x] Application with cover letter
- [x] Business can accept/decline applications
- [x] Real-time notification of application status

### Premium Features
- [x] AI-powered internship recommendations (OpenAI GPT-4o)
- [x] One-time payment of 5,000 FCFA via MTN Mobile Money (MOCKED)

### UI/UX
- [x] Splash screen with animated logo
- [x] Welcome/landing page
- [x] Light/dark mode toggle
- [x] Mobile-responsive design
- [x] Green-themed professional design

## What's Been Implemented

### January 6, 2025 - MVP Launch
- Complete authentication system (register, login, verify email)
- Social feed with posts, likes, comments, shares, reposts
- User profiles with follower/following system
- Internship posting and application workflow
- Real-time notifications via WebSocket
- Direct messaging between mutual followers
- Search functionality for users and internships
- Settings page with profile editing
- Light/dark mode toggle
- Premium upgrade page with mock MTN MoMo payment
- AI-powered recommendations integration (Emergent LLM Key)

## Tech Stack
- **Frontend**: React, TailwindCSS, Shadcn/UI, Lucide Icons
- **Backend**: FastAPI (Python)
- **Database**: MongoDB
- **Real-time**: WebSocket
- **AI**: OpenAI GPT-4o via Emergent Integrations
- **Email**: Resend API (verification emails)

## Prioritized Backlog

### P0 - Critical (Done)
- [x] User authentication
- [x] Social feed
- [x] Internship posting/applying

### P1 - High Priority
- [ ] Image uploads for posts/profiles (currently URL-based)
- [ ] Email notifications for application status
- [ ] Password reset functionality
- [ ] Profile verification badges

### P2 - Medium Priority
- [ ] Advanced search filters (location, skills, date)
- [ ] Save/bookmark internships
- [ ] Application tracking dashboard
- [ ] Analytics for business accounts
- [ ] Resume/CV upload

### P3 - Nice to Have
- [ ] Push notifications (mobile PWA)
- [ ] Video posts
- [ ] Company pages
- [ ] Skills endorsements
- [ ] Interview scheduling

## Next Tasks
1. Add image upload functionality using cloud storage
2. Implement password reset flow
3. Add advanced search filters
4. Create analytics dashboard for businesses
5. Implement resume/CV upload feature

## API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/verify
- GET /api/auth/me

### Users
- GET /api/users/{user_id}
- PUT /api/users/profile
- GET /api/users/search/{query}

### Social
- POST /api/follow/{user_id}
- DELETE /api/follow/{user_id}
- GET /api/followers/{user_id}
- GET /api/following/{user_id}

### Posts
- POST /api/posts
- GET /api/posts/feed
- GET /api/posts/explore
- GET /api/posts/user/{user_id}
- DELETE /api/posts/{post_id}
- POST /api/posts/{post_id}/like
- POST /api/posts/{post_id}/comments
- POST /api/posts/{post_id}/repost
- POST /api/posts/{post_id}/share

### Internships
- POST /api/internships
- GET /api/internships
- GET /api/internships/{internship_id}
- GET /api/internships/business/mine

### Applications
- POST /api/applications
- GET /api/applications/student
- GET /api/applications/business/{internship_id}
- PUT /api/applications/{application_id}/status

### Messages
- POST /api/messages
- GET /api/messages/conversations
- GET /api/messages/{conversation_id}

### Notifications
- GET /api/notifications
- PUT /api/notifications/{notification_id}/read
- PUT /api/notifications/read-all

### Premium
- POST /api/payments/premium
- GET /api/recommendations
