import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import MainLayout from '../components/layout/MainLayout';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { 
  Loader2, CheckCircle, Sparkles, Zap, 
  Target, TrendingUp, Crown, Phone 
} from 'lucide-react';
import { toast } from 'sonner';

const PremiumPage = () => {
  const navigate = useNavigate();
  const { api, user } = useAuth();
  
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  const isPremium = user?.is_premium;

  useEffect(() => {
    if (isPremium) {
      fetchRecommendations();
    }
  }, [isPremium]);

  const fetchRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const response = await api.get('/recommendations');
      setRecommendations(response.data.recommendations || []);
    } catch (error) {
      console.error('Failed to fetch recommendations:', error);
    } finally {
      setLoadingRecs(false);
    }
  };

  const handlePayment = async () => {
    if (!phoneNumber || phoneNumber.length !== 9 || !phoneNumber.startsWith('6')) {
      toast.error('Please enter a valid Cameroon phone number (9 digits starting with 6)');
      return;
    }

    setLoading(true);
    try {
      await api.post('/payments/premium', {
        phone_number: phoneNumber,
        amount: 5000
      });
      setSuccess(true);
      toast.success('Payment successful! Enjoy AI recommendations.');
      
      // Refresh page to update user premium status
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Payment failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (user?.user_type !== 'student') {
    return (
      <MainLayout>
        <div className="max-w-2xl mx-auto text-center py-12">
          <p className="text-muted-foreground">Premium features are for students only</p>
        </div>
      </MainLayout>
    );
  }

  if (success) {
    return (
      <MainLayout>
        <div className="max-w-md mx-auto text-center py-12" data-testid="payment-success">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Payment Successful!
          </h2>
          <p className="text-muted-foreground mb-6">
            You now have access to AI-powered internship recommendations.
          </p>
          <div className="flex justify-center">
            <div className="spinner" />
          </div>
        </div>
      </MainLayout>
    );
  }

  if (isPremium) {
    return (
      <MainLayout>
        <div className="max-w-3xl mx-auto" data-testid="recommendations-page">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-xl flex items-center justify-center">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
                AI Recommendations
              </h1>
              <p className="text-muted-foreground">
                Personalized internships just for you
              </p>
            </div>
          </div>

          {loadingRecs ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : recommendations.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Sparkles className="w-12 h-12 text-primary mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No recommendations yet</h3>
                <p className="text-muted-foreground">
                  Update your profile with skills and location to get personalized recommendations.
                </p>
                <Button 
                  className="mt-4 rounded-full"
                  onClick={() => navigate('/settings')}
                >
                  Update Profile
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {recommendations.map((intern) => (
                <Card 
                  key={intern.internship_id}
                  className="internship-premium cursor-pointer"
                  onClick={() => navigate(`/internships/${intern.internship_id}`)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{intern.title}</h3>
                        <p className="text-muted-foreground">{intern.business_name}</p>
                        <p className="text-sm mt-2 text-foreground line-clamp-2">
                          {intern.description}
                        </p>
                        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                          <span>{intern.location}</span>
                          <span>{intern.duration}</span>
                          {intern.stipend && <span>{intern.stipend}</span>}
                        </div>
                      </div>
                      <div className="shrink-0 ml-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <Sparkles className="w-5 h-5 text-primary" />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto" data-testid="premium-page">
        {/* Hero */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Unlock AI Recommendations
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            Get personalized internship recommendations based on your profile, skills, and location.
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6 text-center">
              <Target className="w-8 h-8 text-primary mx-auto mb-2" />
              <h3 className="font-semibold">Perfect Match</h3>
              <p className="text-sm text-muted-foreground">
                AI finds internships that fit your profile
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <Zap className="w-8 h-8 text-primary mx-auto mb-2" />
              <h3 className="font-semibold">Save Time</h3>
              <p className="text-sm text-muted-foreground">
                No more endless scrolling
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <TrendingUp className="w-8 h-8 text-primary mx-auto mb-2" />
              <h3 className="font-semibold">Better Chances</h3>
              <p className="text-sm text-muted-foreground">
                Apply to the right opportunities
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Payment Card */}
        <Card className="border-primary/20">
          <CardHeader className="text-center">
            <CardTitle>One-Time Payment</CardTitle>
            <div className="text-4xl font-bold text-primary mt-2">
              5,000 <span className="text-lg font-normal text-muted-foreground">FCFA</span>
            </div>
            <CardDescription>
              Pay with MTN Mobile Money
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">MTN Phone Number</Label>
              <div className="flex gap-2">
                <div className="flex items-center px-4 bg-muted rounded-lg text-sm font-medium">
                  +237
                </div>
                <Input
                  id="phone"
                  placeholder="6XXXXXXXX"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 9))}
                  className="flex-1"
                  data-testid="phone-input"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Enter your MTN Mobile Money number
              </p>
            </div>

            <Button 
              onClick={handlePayment}
              disabled={loading || phoneNumber.length !== 9}
              className="w-full rounded-full py-6 font-semibold btn-hover-lift"
              data-testid="pay-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Phone className="w-4 h-4 mr-2" />
                  Pay 5,000 FCFA
                </>
              )}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              This is a mock payment for demonstration purposes.
            </p>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default PremiumPage;
