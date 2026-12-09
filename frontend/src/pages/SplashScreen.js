import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

const SplashScreen = () => {
  const navigate = useNavigate();
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFadeOut(true);
      setTimeout(() => {
        navigate('/welcome');
      }, 500);
    }, 4500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div 
      className={`min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-green-950 flex flex-col items-center justify-center transition-opacity duration-500 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}
      data-testid="splash-screen"
    >
      <div className="relative">
        {/* Animated rings */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-48 h-48 border-2 border-lime-400/20 rounded-full animate-ping" style={{ animationDuration: '2s' }} />
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-40 h-40 border-2 border-lime-400/30 rounded-full animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }} />
        </div>
        
        {/* Glow effect */}
        <div className="absolute inset-0 blur-3xl bg-gradient-to-r from-lime-400/30 to-green-400/30 rounded-full scale-150 animate-pulse" />
        
        {/* Floating Logo */}
        <div className="relative animate-bounce" style={{ animationDuration: '3s' }}>
          <div className="w-32 h-32 md:w-40 md:h-40 bg-white/10 backdrop-blur-xl rounded-3xl flex items-center justify-center border border-white/20 shadow-2xl transform hover:scale-110 transition-transform duration-500">
            <Briefcase className="w-16 h-16 md:w-20 md:h-20 text-lime-400 animate-pulse" strokeWidth={1.5} />
          </div>
        </div>
      </div>
      
      {/* Brand Name with animation */}
      <div className="mt-8 text-center animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Internify<span className="text-lime-400 animate-pulse">CM</span>
        </h1>
        <p className="mt-2 text-green-200/70 text-sm md:text-base tracking-wide animate-fade-in" style={{ animationDelay: '1s' }}>
          Your Gateway to Career Success
        </p>
      </div>

      {/* Loading indicator */}
      <div className="mt-12 flex gap-2">
        <div className="w-3 h-3 bg-lime-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-3 h-3 bg-lime-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-3 h-3 bg-lime-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-lime-400/40 rounded-full animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${5 + Math.random() * 5}s`
            }}
          />
        ))}
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          50% { transform: translateY(-100px) translateX(20px); }
        }
        .animate-float {
          animation: float linear infinite;
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;
