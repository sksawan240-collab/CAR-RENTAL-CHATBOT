import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Sun,
} from 'lucide-react';
import { AnimatedCarShowcase } from '../components/auth/AnimatedCarShowcase';
import { TransitionSuccessModal } from '../components/auth/TransitionSuccessModal';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { extractApiError } from '../services/api';
import {
  evaluatePasswordStrength,
  validateEmail,
  validateFullName,
  validatePhone,
  validateRegisterForm,
} from '../utils/validation';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [showSuccessAnim, setShowSuccessAnim] = useState(false);

  const strength = evaluatePasswordStrength(form.password);
  const allErrors = validateRegisterForm(form);

  const getFieldError = (field: keyof typeof form): string | null => {
    if (!touched[field]) return null;
    if (field === 'fullName') return validateFullName(form.fullName);
    if (field === 'email') return validateEmail(form.email);
    if (field === 'phone') return validatePhone(form.phone);
    if (field === 'password') return allErrors.password || null;
    if (field === 'confirmPassword') return allErrors.confirmPassword || null;
    return null;
  };

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (serverError) setServerError('');
  };

  const handleBlur = (field: keyof typeof form) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
    });

    const errors = validateRegisterForm(form);
    if (Object.keys(errors).length > 0) {
      setServerError('Please fix the highlighted fields before continuing.');
      return;
    }

    setSubmitting(true);
    setServerError('');
    try {
      await register(form);
      showToast('Account created! Redirecting to login.', 'success');
      setShowSuccessAnim(true);
    } catch (err) {
      const msg = extractApiError(err, 'Could not complete registration.');
      setServerError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const strengthColors = [
    'bg-stone-300 dark:bg-stone-700',
    'bg-rose-500',
    'bg-amber-600',
    'bg-amber-400',
    'bg-yellow-400',
  ];

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-8 bg-gradient-to-br from-[#FAF7F0] via-[#F4EEE2] to-[#EFE7D6] dark:from-[#090806] dark:via-[#120F0B] dark:to-[#080705] text-stone-900 dark:text-stone-100 transition-colors duration-300 overflow-hidden">
      {/* Subtle full-bleed architectural golden-hour car backdrop for true glass transparency */}
      <img
        src="/src/assets/images/gold_car_backdrop_1796110851253.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-[0.12] dark:opacity-[0.18]"
      />
      {/* Warm champagne ambient accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-32 w-96 h-96 rounded-full bg-yellow-500/10 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        {/* Left: Transparent Frosted Glass Registration Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-3xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(120,85,20,0.18)] p-6 sm:p-10 flex flex-col justify-between"
        >
          <div>
            {/* Compact header */}
            <div className="flex items-center justify-between gap-4 mb-8">
              <div className="flex items-center gap-2.5">
                <img
                  src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
                  alt="DriveNest Support"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-xl object-cover border border-amber-700/20 dark:border-amber-300/25"
                />
                <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap">
                  DriveNest Support
                </span>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="p-2.5 rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/40 dark:bg-white/[0.04] hover:bg-amber-500/10 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-stone-700" />}
              </button>
            </div>

            <div className="mb-6">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance mb-1.5">
                Create your account
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Register to chat with our car rental assistant, check bookings, and get priority help.
              </p>
            </div>

            {serverError && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Full Name */}
              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Full Name
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  autoComplete="name"
                  placeholder="Aarav Sharma"
                  value={form.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  onBlur={() => handleBlur('fullName')}
                  className="w-full rounded-2xl border border-amber-900/20 dark:border-amber-200/15 bg-white/75 dark:bg-black/35 px-4 py-3 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                />
                {getFieldError('fullName') && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('fullName')}</p>
                )}
              </div>

              {/* Email + Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-email" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    onBlur={() => handleBlur('email')}
                    className="w-full rounded-2xl border border-amber-900/20 dark:border-amber-200/15 bg-white/75 dark:bg-black/35 px-4 py-3 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                  />
                  {getFieldError('email') && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('email')}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    onBlur={() => handleBlur('phone')}
                    className="w-full rounded-2xl border border-amber-900/20 dark:border-amber-200/15 bg-white/75 dark:bg-black/35 px-4 py-3 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                  />
                  {getFieldError('phone') && (
                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('phone')}</p>
                  )}
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="reg-password" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    value={form.password}
                    onChange={(e) => handleChange('password', e.target.value)}
                    onBlur={() => handleBlur('password')}
                    className="w-full rounded-2xl border border-amber-900/20 dark:border-amber-200/15 bg-white/75 dark:bg-black/35 px-4 py-3 pr-11 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-amber-200"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Live Password Strength Meter */}
                {form.password.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`h-1.5 rounded-full transition-colors ${
                            strength.score >= step ? strengthColors[strength.score] : 'bg-stone-200 dark:bg-stone-800'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span>Strength: {strength.label}</span>
                      <span>8–72 chars · A–Z · a–z · 0–9</span>
                    </div>
                  </div>
                )}

                {getFieldError('password') && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('password')}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="reg-confirm" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="reg-confirm"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    onBlur={() => handleBlur('confirmPassword')}
                    className="w-full rounded-2xl border border-amber-900/20 dark:border-amber-200/15 bg-white/75 dark:bg-black/35 px-4 py-3 pr-11 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-amber-200"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {getFieldError('confirmPassword') && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('confirmPassword')}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:opacity-60 text-stone-950 font-semibold text-sm py-3.5 px-6 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  <>
                    Create Account
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-6 text-center text-sm text-stone-600 dark:text-stone-400">
            Already have a DriveNest account?{' '}
            <Link
              to="/login"
              className="font-medium text-amber-700 dark:text-amber-300 hover:underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </motion.div>

        {/* Right: Split Animated Car Visual */}
        <AnimatedCarShowcase mode="register" />
      </div>

      <AnimatePresence>
        {showSuccessAnim && (
          <TransitionSuccessModal
            variant="registration"
            userName={form.fullName}
            onComplete={() => navigate('/login', { replace: true })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
