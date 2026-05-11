import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UtensilsCrossed, ArrowLeft, Home } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>Page Not Found | Metro Kitchen</title>
      </Helmet>
      
      <div className="min-h-screen bg-cream flex items-center justify-center p-6 relative overflow-hidden">
        
        {/* Decorative background circle */}
        <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-gold opacity/3 blur-[100px]" />
        
        <div className="max-w-2xl w-full text-center relative z-10">
          
          <div className="flex justify-center mb-8">
            <div className="relative">
              <UtensilsCrossed 
                size={120} 
                className="text-gold opacity/20" 
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-serif text-8xl font-bold text-charcoal">404</span>
              </div>
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-serif text-charcoal mb-4">
            Recipe Not Found
          </h1>
          
          <p className="text-gray-text text-lg mb-10 max-w-lg mx-auto">
            We couldn't find the page you're looking for. The menu item might have been removed, or the link might be broken.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-6 py-3 rounded-full border border-gold-light text-charcoal hover:bg-black/5 transition-colors w-full sm:w-auto justify-center"
            >
              <ArrowLeft size={18} />
              <span>Go Back</span>
            </button>
            
            <Link 
              to="/"
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-gold hover:bg-gold-dark text-white shadow-lg transition-all w-full sm:w-auto justify-center"
            >
              <Home size={18} />
              <span>Return Home</span>
            </Link>
          </div>

        </div>
      </div>
    </>
  );
};
