import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Mail, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

const VerifyEmailPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyEmail, user } = useAuth();
  
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  // Demo code from registration
  const demoCode = location.state?.verificationCode;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await verifyEmail(code);
      setVerified(true);
      toast.success('Email verified successfully!');
      setTimeout(() => {
        navigate('/feed');
      }, 2000);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  if (verified) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4" data-testid="verify-success">
        <Card className="w-full max-w-md border-border/50 shadow-soft text-center">
          <CardContent className="pt-8 pb-8">
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Email Verified!
            </h2>
            <p className="text-muted-foreground mb-6">
              Your account is now verified. Redirecting to your feed...
            </p>
            <div className="flex justify-center">
              <div className="spinner" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" data-testid="verify-page">
      <Card className="w-full max-w-md border-border/50 shadow-soft">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Verify Your Email
          </CardTitle>
          <CardDescription>
            Enter the 6-character code sent to your email
          </CardDescription>
        </CardHeader>
        <CardContent>
          {demoCode && (
            <div className="mb-6 p-4 bg-accent/10 rounded-lg text-center">
              <p className="text-sm text-muted-foreground mb-2">Demo verification code:</p>
              <p className="text-2xl font-mono font-bold text-accent tracking-widest">{demoCode}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Input
                type="text"
                placeholder="Enter verification code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="text-center text-2xl font-mono tracking-widest h-14"
                required
                data-testid="verification-code-input"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full rounded-full py-6 font-semibold btn-hover-lift"
              disabled={loading || code.length !== 6}
              data-testid="verify-submit-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Verify Email'
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/feed')}
              className="text-muted-foreground"
              data-testid="skip-verify-btn"
            >
              Skip for now
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyEmailPage;
