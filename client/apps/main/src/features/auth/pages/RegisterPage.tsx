import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Phone, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import { useAuthStore } from '../../../stores/authStore';
import api from '../../../lib/api';
import './Auth.css';

const registerSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(50),
  lastName: z.string().min(2, 'Last name must be at least 2 characters').max(50),
  email: z.string().email('Please enter a valid email'),
  phone: z.string().min(10, 'Phone must be at least 10 digits').max(15),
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

type RegisterForm = z.infer<typeof registerSchema>;

const RegisterPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);

  const {
    register,
    handleSubmit,
    formState: { errors },
    trigger,
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const handleNext = async () => {
    const valid = await trigger(['firstName', 'lastName', 'email', 'phone']);
    if (valid) setStep(2);
  };

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    try {
      const payload = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        password: data.password,
      };
      const res = await api.post('/auth/register', payload);
      const { user, accessToken } = res.data.data;
      login(user, accessToken);
      toast.success('Account created successfully!');
      if (user.role === 'admin' || user.role === 'staff_kitchen' || user.role === 'staff_reception') {
        navigate('/restaurant/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || 'Registration failed.';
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
          <p className="auth-brand-subtitle">CREATE YOUR ACCOUNT</p>
          <div className="auth-brand-line" />
          <p className="auth-brand-desc">
            Join our premium hostel management ecosystem.
            Access room management, finance tracking, and resident services
            in one unified platform.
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
            {/* Step Indicator */}
            <div className="auth-steps">
              <div className={`auth-step ${step >= 1 ? 'active' : ''}`}>
                <span className="auth-step-num">1</span>
                <span className="auth-step-label">Personal Info</span>
              </div>
              <div className="auth-step-line" />
              <div className={`auth-step ${step >= 2 ? 'active' : ''}`}>
                <span className="auth-step-num">2</span>
                <span className="auth-step-label">Security</span>
              </div>
            </div>

            <form className="auth-form" onSubmit={handleSubmit(onSubmit)}>
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="auth-step-content"
                >
                  <div className="auth-row">
                    <Input
                      label="First Name"
                      placeholder="John"
                      icon={<User size={18} />}
                      error={errors.firstName?.message}
                      {...register('firstName')}
                    />
                    <Input
                      label="Last Name"
                      placeholder="Doe"
                      icon={<User size={18} />}
                      error={errors.lastName?.message}
                      {...register('lastName')}
                    />
                  </div>

                  <Input
                    label="Email"
                    type="email"
                    placeholder="name@example.com"
                    icon={<Mail size={18} />}
                    error={errors.email?.message}
                    {...register('email')}
                  />

                  <Input
                    label="Phone Number"
                    type="tel"
                    placeholder="+233 XX XXX XXXX"
                    icon={<Phone size={18} />}
                    error={errors.phone?.message}
                    {...register('phone')}
                  />

                  <Button
                    type="button"
                    fullWidth
                    size="lg"
                    onClick={handleNext}
                  >
                    Continue
                  </Button>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="auth-step-content"
                >
                  <Input
                    label="Password"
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

                  <div className="auth-btn-group">
                    <Button
                      type="button"
                      variant="ghost"
                      size="lg"
                      onClick={() => setStep(1)}
                    >
                      Back
                    </Button>
                    <Button
                      type="submit"
                      size="lg"
                      loading={loading}
                      fullWidth
                    >
                      Create Account
                    </Button>
                  </div>
                </motion.div>
              )}
            </form>

            <p className="auth-footer">
              Already have an account?{' '}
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

export default RegisterPage;
