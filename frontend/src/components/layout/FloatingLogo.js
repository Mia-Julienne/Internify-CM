import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

const FloatingLogo = () => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show floating logo when scrolled down more than 200px
      setIsVisible(window.scrollY > 200);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <button
      onClick={() => {
        navigate('/feed');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className="fixed bottom-24 right-4 md:bottom-8 z-40 animate-bounce"
      style={{ animationDuration: '3s' }}
      data-testid="floating-logo"
    >
      <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center shadow-lg hover:shadow-xl transition-all hover:scale-110 border-2 border-primary-foreground/20">
        <Briefcase className="w-6 h-6 text-primary-foreground" />
      </div>
    </button>
  );
};

export default FloatingLogo;
