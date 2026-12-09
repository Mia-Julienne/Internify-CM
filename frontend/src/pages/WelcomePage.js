import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { 
  Briefcase, Users, TrendingUp, CheckCircle, ArrowRight, 
  Sparkles, MapPin, Brain, Target, Zap, Shield, Star,
  GraduationCap, Building2, Globe
} from 'lucide-react';

const WelcomePage = () => {
  const navigate = useNavigate();
  const heroRef = useRef(null);

  useEffect(() => {
    // Parallax effect
    const handleScroll = () => {
      if (heroRef.current) {
        const scrolled = window.scrollY;
        heroRef.current.style.transform = `translateY(${scrolled * 0.3}px)`;
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const features = [
    { icon: Users, title: 'Connect', desc: 'Build your professional network with students and companies', color: 'text-blue-500' },
    { icon: Briefcase, title: 'Discover', desc: 'Find internships that match your skills and goals', color: 'text-green-500' },
    { icon: TrendingUp, title: 'Grow', desc: 'Advance your career with real-world experience', color: 'text-purple-500' },
  ];

  const stats = [
    { value: '10K+', label: 'Active Students' },
    { value: '500+', label: 'Companies' },
    { value: '2K+', label: 'Internships' },
    { value: '95%', label: 'Match Rate' },
  ];

  const aiFeatures = [
    { icon: Brain, title: 'Smart Matching', desc: 'AI analyzes your skills, qualifications, and preferences' },
    { icon: MapPin, title: 'Location-Based', desc: 'Get recommendations based on your geographical location' },
    { icon: Target, title: 'Skill Alignment', desc: 'Match internships with your expertise and learning goals' },
  ];

  return (
    <div className="min-h-screen bg-background overflow-hidden" data-testid="welcome-page">
      {/* Header */}
      <header className="glass fixed top-0 left-0 right-0 z-50 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 group cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center animate-bounce" style={{ animationDuration: '3s' }}>
              <Briefcase className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Internify<span className="text-primary">CM</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              onClick={() => navigate('/login')}
              data-testid="header-login-btn"
              className="hidden sm:flex"
            >
              Sign In
            </Button>
            <Button 
              onClick={() => navigate('/register/student')}
              className="rounded-full"
              data-testid="header-register-btn"
            >
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-24 pb-16 px-4 md:px-8 relative min-h-screen flex items-center">
        {/* Animated background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-primary/5 to-accent/5 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10" ref={heroRef}>
          {/* Left Content */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium animate-fade-in-up">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>AI-Powered Career Matching</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-foreground leading-tight animate-fade-in-up" style={{ fontFamily: 'Manrope, sans-serif', animationDelay: '0.2s' }}>
              Launch Your
              <span className="text-primary block relative">
                Career Journey
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none">
                  <path d="M2 10C50 2 100 2 150 6C200 10 250 10 298 2" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-accent animate-draw" />
                </svg>
              </span>
            </h1>
            
            <p className="text-lg text-muted-foreground max-w-lg animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
              Connect with top companies, discover internship opportunities tailored to your skills and location, and build your professional network. Your dream career starts here.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
              <Button 
                size="lg"
                onClick={() => navigate('/register/student')}
                className="rounded-full px-8 py-6 text-base font-semibold shadow-lg btn-hover-lift group"
                data-testid="student-register-btn"
              >
                <GraduationCap className="w-5 h-5 mr-2 group-hover:animate-bounce" />
                Join as Student
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="outline"
                size="lg"
                onClick={() => navigate('/register/business')}
                className="rounded-full px-8 py-6 text-base font-semibold group"
                data-testid="business-register-btn"
              >
                <Building2 className="w-5 h-5 mr-2 group-hover:animate-bounce" />
                Post Internships
              </Button>
            </div>

            {/* Trust Indicators */}
            <div className="flex items-center gap-6 pt-4 animate-fade-in-up" style={{ animationDelay: '0.8s' }}>
              {stats.map((stat, i) => (
                <div key={i} className="text-center group cursor-pointer">
                  <div className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Content - Image Grid */}
          <div className="lg:col-span-6 relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="h-48 rounded-2xl overflow-hidden shadow-soft transform hover:scale-105 transition-transform duration-500 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                  <img 
                    src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop"
                    alt="Students collaborating"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="h-32 rounded-2xl bg-gradient-to-br from-primary to-primary/70 p-4 flex flex-col justify-end transform hover:scale-105 transition-transform duration-500 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
                  <CheckCircle className="w-8 h-8 text-primary-foreground mb-2" />
                  <p className="text-primary-foreground font-semibold text-sm">Verified Companies</p>
                </div>
              </div>
              <div className="space-y-4 pt-8">
                <div className="h-32 rounded-2xl bg-gradient-to-br from-accent to-accent/70 p-4 flex flex-col justify-end transform hover:scale-105 transition-transform duration-500 animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
                  <TrendingUp className="w-8 h-8 text-accent-foreground mb-2" />
                  <p className="text-accent-foreground font-semibold text-sm">Career Growth</p>
                </div>
                <div className="h-48 rounded-2xl overflow-hidden shadow-soft transform hover:scale-105 transition-transform duration-500 animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
                  <img 
                    src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop"
                    alt="Team meeting"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
            
            {/* Floating badge */}
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-card border shadow-lg rounded-full px-6 py-3 flex items-center gap-3 animate-bounce" style={{ animationDuration: '3s' }}>
              <div className="flex -space-x-2">
                <div className="w-8 h-8 rounded-full bg-primary/20 border-2 border-background" />
                <div className="w-8 h-8 rounded-full bg-accent/20 border-2 border-background" />
                <div className="w-8 h-8 rounded-full bg-blue-500/20 border-2 border-background" />
              </div>
              <span className="text-sm font-medium">+500 joined this week</span>
            </div>
          </div>
        </div>
      </section>

      {/* AI Recommendations Section */}
      <section className="py-20 px-4 md:px-8 bg-gradient-to-b from-primary/5 to-background relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-accent/10 rounded-full text-accent text-sm font-medium mb-4">
              <Sparkles className="w-4 h-4" />
              <span>Premium Feature</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              AI-Powered Recommendations
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Let our AI match you with perfect internships based on your skills, qualifications, and location.
              <span className="text-primary font-semibold"> One-time payment of 5,000 FCFA</span> for lifetime access.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {aiFeatures.map((feature, i) => (
              <div 
                key={i}
                className="bg-card rounded-2xl p-8 border border-border/50 card-hover text-center group"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                  <feature.icon className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <div className="inline-flex items-center gap-4 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/10 rounded-2xl p-6 border border-primary/20">
              <div className="text-left">
                <p className="text-2xl font-bold text-foreground">5,000 FCFA</p>
                <p className="text-sm text-muted-foreground">One-time payment via MTN MoMo</p>
              </div>
              <Button 
                size="lg"
                onClick={() => navigate('/register/student')}
                className="rounded-full btn-hover-lift"
              >
                Get Started
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: 'Manrope, sans-serif' }}>
              Why Choose Internify CM?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              We bridge the gap between talented students and forward-thinking companies in Cameroon.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <div 
                key={i}
                className="bg-card rounded-2xl p-8 border border-border/50 card-hover group"
              >
                <div className={`w-14 h-14 bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                  <feature.icon className={`w-7 h-7 ${feature.color}`} />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  {feature.title}
                </h3>
                <p className="text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 px-4 md:px-8 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
                Join Thousands Building Their Future
              </h2>
              <div className="space-y-4">
                {[
                  { icon: Shield, text: 'Verified companies and safe applications' },
                  { icon: Zap, text: 'Real-time notifications and messaging' },
                  { icon: Globe, text: 'Connect with businesses across Cameroon' },
                  { icon: Star, text: 'Build your professional profile and network' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3 p-4 bg-card rounded-xl border border-border/50">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="font-medium">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="aspect-video rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800&auto=format&fit=crop"
                  alt="Team collaboration"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -left-6 bg-card rounded-2xl p-4 shadow-lg border">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <p className="font-bold">95% Success Rate</p>
                    <p className="text-sm text-muted-foreground">Students finding internships</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 md:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Ready to Start Your Journey?
          </h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join thousands of students and companies already using Internify CM to build the future workforce of Cameroon.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg"
              onClick={() => navigate('/login')}
              className="rounded-full px-8 py-6 text-base font-semibold shadow-lg btn-hover-lift"
              data-testid="cta-login-btn"
            >
              Get Started Now
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center animate-bounce" style={{ animationDuration: '3s' }}>
              <Briefcase className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">Internify CM</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2025 Internify CM. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default WelcomePage;
