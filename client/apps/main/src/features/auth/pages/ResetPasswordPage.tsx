import React, { useState } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Lock, KeyRound, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import api from '../../../lib/api';
import './Auth.css';

const resetPasswordSchema = z.object({
  otp: z.string().min(6, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/,
      'Must include uppercase, lowercase, number, and special character'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ResetPasswordForm = z.infer<typeof resetPasswordSchema>;

const ResetPasswordPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const queryEmail = searchParams.get('email');
  const queryOtp = searchParams.get('otp');

  const email = location.state?.email || queryEmail || '';
  const isMagicLink = Boolean(queryOtp && queryOtp.length > 6);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      otp: queryOtp || '',
    }
  });

  const onSubmit = async (data: ResetPasswordForm) => {
    if (!email) {
      toast.error('Session expired. Please restart the forgot password process.');
      navigate('/forgot-password');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        email,
        otp: data.otp,
        password: data.password,
      });
      toast.success(res.data.message || 'Password reset successfully');
      navigate('/login');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || 'Failed to reset password. Please try again.';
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
          <p className="auth-brand-subtitle">SECURE RESET</p>
          <div className="auth-brand-line" />
          <p className="auth-brand-desc">
            Create a new strong password to secure your account.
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
            <h2 className="auth-title">{isMagicLink ? 'Set Up Password' : 'Reset Password'}</h2>
            <p className="auth-subtitle">
              {isMagicLink
                ? 'Create a new strong password to secure your account.'
                : 'Enter the 6-digit code sent to your phone and your new password.'}
            </p>

            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
              {!isMagicLink && (
                <Input
                  label="6-Digit Code"
                  type="text"
                  placeholder="123456"
                  icon={<KeyRound size={18} />}
                  error={errors.otp?.message}
                  {...register('otp')}
                />
              )}
              {isMagicLink && <input type="hidden" {...register('otp')} />}

              <Input
                label="New Password"
                type="password"
                placeholder="Create a strong password"
                icon={<Lock size={18} />}
                error={errors.password?.message}
                helperText="Min 8 chars with uppercase, lowercase, number & special char"
                {...register('password')}
              />

              <Input
                label="Confirm Password"
                type="password"
                placeholder="Repeat your password"
                icon={<Lock size={18} />}
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={loading}
              >
                {isMagicLink ? 'Set Password' : 'Reset Password'}
              </Button>
            </form>
          </div>

          <p className="auth-copyright">
            © {new Date().getFullYear()} Metro Plus Hostel. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
