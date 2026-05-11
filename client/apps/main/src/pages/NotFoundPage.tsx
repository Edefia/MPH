import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft, Home } from 'lucide-react';
import { Helmet } from 'react-helmet-async';

export const NotFoundPage = () => {
  const navigate = useNavigate();
  
  return (
    <>
      <Helmet>
        <title>Page Not Found | Metro Plus Hostel</title>
      </Helmet>
      
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-6 overflow-hidden relative">
        
        {/* Background decorative elements */}
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] rounded-full bg-[var(--gold)] opacity-[0.03] blur-[100px]" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[30%] h-[30%] rounded-full bg-[var(--navy)] opacity-[0.05] blur-[80px]" />
        
        <div className="max-w-2xl w-full text-center relative z-10">
          
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex justify-center mb-8"
          >
            <div className="relative">
              <Compass 
                size={120} 
                className="text-[var(--gold)] opacity-20 animate-spin" 
                style={{ animationDuration: '15s' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="serif text-8xl font-bold gradient-text">404</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h1 className="text-3xl md:text-4xl serif text-[var(--text-primary)] mb-4">
              Looks like you've wandered off track
            </h1>
            
            <p className="text-[var(--text-secondary)] text-lg mb-10 max-w-lg mx-auto">
              We couldn't find the page you're looking for. It might have been moved, deleted, or perhaps it never existed in the first place.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 px-6 py-3 rounded-full border border-[var(--border-light)] text-[var(--text-primary)] hover:bg-[var(--glass-bg)] transition-colors w-full sm:w-auto justify-center"
            >
              <ArrowLeft size={18} />
              <span>Go Back</span>
            </button>
            
            <Link 
              to="/"
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[var(--gold)] to-[var(--gold-dark)] text-white shadow-lg hover:shadow-[var(--shadow-glow)] transition-all w-full sm:w-auto justify-center"
            >
              <Home size={18} />
              <span>Return Home</span>
            </Link>
          </motion.div>

        </div>
      </div>
    </>
  );
};
