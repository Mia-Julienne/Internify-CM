import React, { useState } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Briefcase, ArrowLeft, Loader2, User, Building2, Plus, X, GraduationCap, MapPin, Globe, Mail } from 'lucide-react';
import { toast } from 'sonner';

const RegisterPage = () => {
  const { userType } = useParams();
  const navigate = useNavigate();
  const { api } = useAuth();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  // Student fields
  const [studentData, setStudentData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    school: '',
    university_level: '',
    speciality: '',
    skills: [],
    location: '',
  });
  
  // Business fields
  const [businessData, setBusinessData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    company_name: '',
    business_email: '',
    company_website: '',
    company_size: '',
    company_location: '',
    company_description: '',
  });
  
  const [newSkill, setNewSkill] = useState('');

  const isStudent = userType === 'student';
  const data = isStudent ? studentData : businessData;
  const setData = isStudent ? setStudentData : setBusinessData;

  const universityLevels = [
    { value: 'freshman', label: 'Freshman (Year 1)' },
    { value: 'sophomore', label: 'Sophomore (Year 2)' },
    { value: 'junior', label: 'Junior (Year 3)' },
    { value: 'senior', label: 'Senior (Year 4)' },
    { value: 'graduate', label: 'Graduate Student' },
    { value: 'phd', label: 'PhD Student' },
  ];

  const companySizes = [
    { value: '1-10', label: '1-10 employees' },
    { value: '11-50', label: '11-50 employees' },
    { value: '51-200', label: '51-200 employees' },
    { value: '201-500', label: '201-500 employees' },
    { value: '500+', label: '500+ employees' },
  ];

  const addSkill = () => {
    if (newSkill.trim() && !studentData.skills.includes(newSkill.trim())) {
      setStudentData(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const removeSkill = (skill) => {
    setStudentData(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill)
    }));
  };

  const validateStep1 = () => {
    if (!data.email || !data.password || !data.confirmPassword || !data.full_name) {
      toast.error('Please fill in all required fields');
      return false;
    }
    if (data.password !== data.confirmPassword) {
      toast.error('Passwords do not match');
      return false;
    }
    if (data.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (isStudent) {
      if (!studentData.school || !studentData.university_level || !studentData.speciality) {
        toast.error('Please fill in all required fields');
        return;
      }
    } else {
      if (!businessData.company_name || !businessData.business_email || !businessData.company_size || !businessData.company_location) {
        toast.error('Please fill in all required fields');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = isStudent ? '/auth/register/student' : '/auth/register/business';
      const payload = isStudent ? {
        email: studentData.email,
        password: studentData.password,
        full_name: studentData.full_name,
        school: studentData.school,
        university_level: studentData.university_level,
        speciality: studentData.speciality,
        skills: studentData.skills,
        location: studentData.location,
      } : {
        email: businessData.email,
        password: businessData.password,
        full_name: businessData.full_name,
        company_name: businessData.company_name,
        business_email: businessData.business_email,
        company_website: businessData.company_website,
        company_size: businessData.company_size,
        company_location: businessData.company_location,
        company_description: businessData.company_description,
      };

      const response = await api.post(endpoint, payload);
      localStorage.setItem('token', response.data.token);
      
      toast.success('Registration successful! Check your email for verification code.');
      navigate('/verify', { state: { verificationCode: response.data.verification_code } });
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex" data-testid="register-page">
      {/* Left Side - Form */}
      <div className="flex-1 flex items-center justify-center p-4 md:p-8 overflow-y-auto">
        <div className="w-full max-w-lg">
          <button
            onClick={() => step === 1 ? navigate('/welcome') : setStep(1)}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
            data-testid="back-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 1 ? 'Back to home' : 'Back'}
          </button>

          {/* Progress indicator */}
          <div className="flex items-center gap-2 mb-6">
            <div className={`h-2 flex-1 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
            <div className={`h-2 flex-1 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
          </div>

          <Card className="border-border/50 shadow-soft">
            <CardHeader className="space-y-1 pb-4">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isStudent ? 'bg-primary/10' : 'bg-accent/10'}`}>
                  {isStudent ? (
                    <GraduationCap className="w-6 h-6 text-primary" />
                  ) : (
                    <Building2 className="w-6 h-6 text-accent" />
                  )}
                </div>
                <div>
                  <CardTitle className="text-2xl" style={{ fontFamily: 'Manrope, sans-serif' }}>
                    {isStudent ? 'Student' : 'Business'} Account
                  </CardTitle>
                  <CardDescription>
                    Step {step} of 2 - {step === 1 ? 'Basic Info' : isStudent ? 'Education & Skills' : 'Company Details'}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {step === 1 ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="full_name">{isStudent ? 'Full Name' : 'Contact Person Name'} *</Label>
                      <Input
                        id="full_name"
                        placeholder={isStudent ? 'John Doe' : 'Jane Smith'}
                        value={data.full_name}
                        onChange={(e) => setData({ ...data, full_name: e.target.value })}
                        required
                        data-testid="fullname-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        value={data.email}
                        onChange={(e) => setData({ ...data, email: e.target.value })}
                        required
                        data-testid="email-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Password *</Label>
                      <Input
                        id="password"
                        type="password"
                        placeholder="••••••••"
                        value={data.password}
                        onChange={(e) => setData({ ...data, password: e.target.value })}
                        required
                        data-testid="password-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">Confirm Password *</Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        placeholder="••••••••"
                        value={data.confirmPassword}
                        onChange={(e) => setData({ ...data, confirmPassword: e.target.value })}
                        required
                        data-testid="confirm-password-input"
                      />
                    </div>

                    <Button 
                      type="button"
                      onClick={handleNext}
                      className="w-full rounded-full py-6 font-semibold btn-hover-lift"
                      data-testid="next-step-btn"
                    >
                      Continue
                    </Button>
                  </>
                ) : isStudent ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="school">School/University *</Label>
                      <Input
                        id="school"
                        placeholder="e.g., University of Buea"
                        value={studentData.school}
                        onChange={(e) => setStudentData({ ...studentData, school: e.target.value })}
                        required
                        data-testid="school-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="university_level">University Level *</Label>
                      <Select
                        value={studentData.university_level}
                        onValueChange={(value) => setStudentData({ ...studentData, university_level: value })}
                      >
                        <SelectTrigger data-testid="level-select">
                          <SelectValue placeholder="Select your level" />
                        </SelectTrigger>
                        <SelectContent>
                          {universityLevels.map((level) => (
                            <SelectItem key={level.value} value={level.value}>
                              {level.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="speciality">Speciality/Major *</Label>
                      <Input
                        id="speciality"
                        placeholder="e.g., Computer Science"
                        value={studentData.speciality}
                        onChange={(e) => setStudentData({ ...studentData, speciality: e.target.value })}
                        required
                        data-testid="speciality-input"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="location"
                          placeholder="e.g., Douala, Cameroon"
                          value={studentData.location}
                          onChange={(e) => setStudentData({ ...studentData, location: e.target.value })}
                          className="pl-10"
                          data-testid="location-input"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Skills</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {studentData.skills.map((skill, i) => (
                          <Badge key={i} variant="secondary" className="skill-tag">
                            {skill}
                            <button
                              type="button"
                              onClick={() => removeSkill(skill)}
                              className="ml-2 hover:text-destructive"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add a skill (e.g., Python)"
                          value={newSkill}
                          onChange={(e) => setNewSkill(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                          data-testid="skill-input"
                        />
                        <Button type="button" variant="outline" onClick={addSkill}>
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full rounded-full py-6 font-semibold btn-hover-lift"
                      disabled={loading}
                      data-testid="register-submit-btn"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        'Create Account'
                      )}
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="company_name">Company Name *</Label>
                      <div className="relative">
                        <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="company_name"
                          placeholder="e.g., Acme Inc."
                          value={businessData.company_name}
                          onChange={(e) => setBusinessData({ ...businessData, company_name: e.target.value })}
                          className="pl-10"
                          required
                          data-testid="company-name-input"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="business_email">Business Email *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="business_email"
                          type="email"
                          placeholder="contact@company.com"
                          value={businessData.business_email}
                          onChange={(e) => setBusinessData({ ...businessData, business_email: e.target.value })}
                          className="pl-10"
                          required
                          data-testid="business-email-input"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="company_website">Company Website</Label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="company_website"
                          placeholder="https://www.company.com"
                          value={businessData.company_website}
                          onChange={(e) => setBusinessData({ ...businessData, company_website: e.target.value })}
                          className="pl-10"
                          data-testid="company-website-input"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="company_size">Company Size *</Label>
                      <Select
                        value={businessData.company_size}
                        onValueChange={(value) => setBusinessData({ ...businessData, company_size: value })}
                      >
                        <SelectTrigger data-testid="company-size-select">
                          <SelectValue placeholder="Select company size" />
                        </SelectTrigger>
                        <SelectContent>
                          {companySizes.map((size) => (
                            <SelectItem key={size.value} value={size.value}>
                              {size.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="company_location">Company Location *</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="company_location"
                          placeholder="e.g., Douala, Cameroon"
                          value={businessData.company_location}
                          onChange={(e) => setBusinessData({ ...businessData, company_location: e.target.value })}
                          className="pl-10"
                          required
                          data-testid="company-location-input"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="company_description">Company Description</Label>
                      <Textarea
                        id="company_description"
                        placeholder="Tell us about your company..."
                        value={businessData.company_description}
                        onChange={(e) => setBusinessData({ ...businessData, company_description: e.target.value })}
                        rows={3}
                        data-testid="company-desc-input"
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full rounded-full py-6 font-semibold btn-hover-lift"
                      disabled={loading}
                      data-testid="register-submit-btn"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        'Create Account'
                      )}
                    </Button>
                  </>
                )}
              </form>

              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Already have an account?{' '}
                  <Link to="/login" className="text-primary hover:underline font-medium" data-testid="login-link">
                    Sign in
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right Side - Decorative */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-green-800 to-green-950 items-center justify-center p-8 relative overflow-hidden">
        {/* Floating decorations */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-32 h-32 bg-lime-400/10 rounded-full blur-2xl animate-pulse" />
          <div className="absolute bottom-20 right-20 w-40 h-40 bg-green-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        </div>
        
        <div className="max-w-md text-center text-white relative z-10">
          <div className="w-20 h-20 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center mx-auto mb-6 border border-white/20 animate-bounce" style={{ animationDuration: '3s' }}>
            <Briefcase className="w-10 h-10 text-lime-400" />
          </div>
          <h2 className="text-3xl font-bold mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {isStudent ? 'Start Your Career Journey' : 'Find Top Talent'}
          </h2>
          <p className="text-green-200/70">
            {isStudent 
              ? 'Join thousands of students discovering internship opportunities and building their professional network.'
              : 'Connect with motivated students and interns ready to contribute to your organization\'s success.'}
          </p>
          
          {/* Feature highlights */}
          <div className="mt-8 space-y-3">
            {(isStudent ? [
              'AI-powered job recommendations',
              'Real-time notifications',
              'Direct messaging with recruiters'
            ] : [
              'Post unlimited internships',
              'AI candidate matching',
              'Real-time application tracking'
            ]).map((feature, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-green-200/80">
                <div className="w-5 h-5 bg-lime-400/20 rounded-full flex items-center justify-center">
                  <div className="w-2 h-2 bg-lime-400 rounded-full" />
                </div>
                {feature}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
