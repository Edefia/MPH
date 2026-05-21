import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft, Home } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import './NotFoundPage.css';

export const NotFoundPage = () => {
  const navigate = useNavigate();
  
  return (
    <>
      <Helmet>
        <title>Page Not Found | Metro Plus Hostel</title>
      </Helmet>
      
      <div className="not-found-container">
        
        {/* Background decorative elements */}
        <div className="not-found-decor-1" />
        <div className="not-found-decor-2" />
        
        <div className="not-found-content">
          
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="not-found-icon-wrapper"
          >
            <div className="not-found-icon-inner">
              <Compass 
                size={120} 
                className="not-found-compass animate-spin" 
                style={{ animationDuration: '15s' }}
              />
              <div className="not-found-number">
                <span className="not-found-404 gradient-text">404</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h1 className="not-found-title">
              Looks like you've wandered off track
            </h1>
            
            <p className="not-found-desc">
              We couldn't find the page you're looking for. It might have been moved, deleted, or perhaps it never existed in the first place.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="not-found-actions"
          >
            <button 
              onClick={() => navigate(-1)}
              className="not-found-btn not-found-btn-back"
            >
              <ArrowLeft size={18} />
              <span>Go Back</span>
            </button>
            
            <Link 
              to="/"
              className="not-found-btn not-found-btn-home"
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

