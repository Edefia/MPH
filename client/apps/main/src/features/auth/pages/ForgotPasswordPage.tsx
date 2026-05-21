import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import api from '../../../lib/api';
import './Auth.css';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email'),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

const ForgotPasswordPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordForm) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', data);
      toast.success(res.data.message || 'OTP sent to your phone');
      // Redirect to reset password page with email in state
      navigate('/reset-password', { state: { email: data.email } });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || 'Failed to send reset code. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left — Brand Panel */}
      <div className="auth-brand">
        <div className="auth-brand-content">
          <div className="auth-brand-icon">✦</div>
          <h1 className="auth-brand-title">Metro Plus</h1>
          <p className="auth-brand-subtitle">PASSWORD RECOVERY</p>
          <div className="auth-brand-line" />
          <p className="auth-brand-desc">
            Regain access to your management portal securely.
          </p>
        </div>
      </div>

      {/* Right — Form Panel */}
      <div className="auth-form-panel">
        <motion.div
          className="auth-container"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
        >
          <div className="auth-card">
            <button className="auth-back-button" onClick={() => navigate(-1)} aria-label="Go back">
              <ArrowLeft size={20} />
            </button>
            <h2 className="auth-title">Forgot Password</h2>
            <p className="auth-subtitle">Enter your email to receive a 6-digit reset code via SMS</p>

            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
              <Input
                label="Email"
                type="email"
                placeholder="name@metroplushostel.com"
                icon={<Mail size={18} />}
                error={errors.email?.message}
                {...register('email')}
              />

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loading}
              >
                Send Reset Code
              </Button>
            </form>

            <p className="auth-footer">
              Remember your password?{' '}
              <Link to="/login" className="auth-link">
                Sign in
              </Link>
            </p>
          </div>

          <p className="auth-copyright">
            © {new Date().getFullYear()} Metro Plus Hostel. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
