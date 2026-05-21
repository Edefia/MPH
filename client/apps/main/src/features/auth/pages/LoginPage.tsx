import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowLeft, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import { useAuthStore } from '../../../stores/authStore';
import api from '../../../lib/api';
import './Auth.css';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

const otpSchema = z.object({
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d+$/, 'OTP must be numbers only'),
});
type OtpForm = z.infer<typeof otpSchema>;

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerOtp,
    handleSubmit: handleOtpSubmit,
    formState: { errors: otpErrors },
  } = useForm<OtpForm>({
    resolver: zodResolver(otpSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', data);
      if (res.data.data?.requiresPasswordReset) {
        toast.success(res.data.message || 'Please reset your temporary password.');
        navigate('/reset-password', { state: { email: res.data.data.email } });
        return;
      }
      
      if (res.data.data?.requiresOtp) {
        setLoginEmail(res.data.data.email);
        setRequiresOtp(true);
        toast.success(res.data.message || 'OTP sent to your phone');
        return;
      }

      const { user, accessToken } = res.data.data;
      login(user, accessToken);
      toast.success(`Welcome back, ${user.firstName}!`);
      if (user.role === 'admin' || user.role === 'staff_kitchen' || user.role === 'staff_reception') {
        navigate('/restaurant/dashboard');
      } else {
        navigate('/');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || 'Login failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const onOtpSubmit = async (data: OtpForm) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-login-otp', {
        email: loginEmail,
        otp: data.otp,
      });

      const { user, accessToken } = res.data.data;
      login(user, accessToken);
      toast.success(`Welcome back, ${user.firstName}!`);
      if (user.role === 'admin' || user.role === 'staff_kitchen' || user.role === 'staff_reception') {
        navigate('/restaurant/dashboard');
      } else {
        navigate('/');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || 'Verification failed. Please try again.';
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
          <p className="auth-brand-subtitle">HOSTEL MANAGEMENT</p>
          <div className="auth-brand-line" />
          <p className="auth-brand-desc">
            A premium digital ecosystem designed for modern hostel operations. Thus
            managing rooms, tenants, finances, and services with elegance.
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
            <h2 className="auth-title">{requiresOtp ? 'Two-Factor Authentication' : 'Welcome Back'}</h2>
            <p className="auth-subtitle">{requiresOtp ? 'Enter the 6-digit code sent to your phone' : 'Sign in to your management portal'}</p>

            {requiresOtp ? (
              <form className="auth-form" onSubmit={handleOtpSubmit(onOtpSubmit)}>
                <Input
                  label="Authentication Code"
                  type="text"
                  placeholder="123456"
                  maxLength={6}
                  icon={<KeyRound size={18} />}
                  error={otpErrors.otp?.message}
                  {...registerOtp('otp')}
                />

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  loading={loading}
                >
                  Verify Code
                </Button>

                <div className="auth-options" style={{ justifyContent: 'center', marginTop: '1rem' }}>
                  <button type="button" onClick={() => setRequiresOtp(false)} className="auth-forgot" style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                    Cancel & Return to Login
                  </button>
                </div>
              </form>
            ) : (
              <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
                <Input
                  label="Email"
                  type="email"
                  placeholder="name@metroplushostel.com"
                  icon={<Mail size={18} />}
                  error={errors.email?.message}
                  {...register('email')}
                />

                <Input
                  label="Password"
                  type="password"
                  placeholder="Enter your password"
                  icon={<Lock size={18} />}
                  error={errors.password?.message}
                  {...register('password')}
                />

                <div className="auth-options">
                  <label className="auth-remember">
                    <input type="checkbox" />
                    <span>Remember me</span>
                  </label>
                  <Link to="/forgot-password" className="auth-forgot">
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  loading={loading}
                >
                  Sign In
                </Button>
              </form>
            )}

            {!requiresOtp && (
              <p className="auth-footer">
                Don't have an account?{' '}
                <Link to="tel:0556893894" className="auth-link">
                  Contact Admin
                </Link>
              </p>
            )}
          </div>

          <p className="auth-copyright">
            © {new Date().getFullYear()} Metro Plus Hostel. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default LoginPage;
