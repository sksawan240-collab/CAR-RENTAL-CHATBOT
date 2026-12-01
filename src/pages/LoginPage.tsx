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
import { validateEmail } from '../utils/validation';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, completeAuthTransition } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [grantedUserName, setGrantedUserName] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const user = await login({ email, password, rememberMe }, true);
      setGrantedUserName(user.fullName);
    } catch (err) {
      const msg = extractApiError(err, 'Invalid email or password.');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-8 bg-gradient-to-br from-[#FAF7F0] via-[#F4EEE2] to-[#EFE7D6] dark:from-[#090806] dark:via-[#120F0B] dark:to-[#080705] text-stone-900 dark:text-stone-100 transition-colors duration-300 overflow-hidden">
      {/* Subtle full-bleed architectural golden-hour car backdrop */}
      <img
        src="/src/assets/images/gold_car_backdrop_1796110851253.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-[0.12] dark:opacity-[0.18]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-96 h-96 rounded-full bg-amber-400/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-32 w-96 h-96 rounded-full bg-yellow-500/10 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        {/* Left: Transparent Frosted Glass Login Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-3xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl shadow-[0_20px_60px_-15px_rgba(120,85,20,0.18)] p-6 sm:p-10 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-4 mb-10">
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

            <div className="mb-7">
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance mb-1.5">
                Sign in to DriveNest
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400">
                Access your rental assistant, live vehicle inventory, and active bookings.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full rounded-2xl border border-amber-900/20 dark:border-amber-200/15 bg-white/75 dark:bg-black/35 px-4 py-3 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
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
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-amber-900/30 dark:border-amber-200/30 accent-amber-500 focus:ring-amber-500"
                  />
                  <span>Remember me for 30 days</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:opacity-60 text-stone-950 font-semibold text-sm py-3.5 px-6 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verifying credentials…
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-8 text-center text-sm text-stone-600 dark:text-stone-400">
            New to DriveNest?{' '}
            <Link
              to="/register"
              className="font-medium text-amber-700 dark:text-amber-300 hover:underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>
        </motion.div>

        {/* Right: Split Animated Car Visual */}
        <AnimatedCarShowcase mode="login" />
      </div>

      <AnimatePresence>
        {grantedUserName !== null && (
          <TransitionSuccessModal
            variant="login"
            userName={grantedUserName}
            onComplete={() => {
              completeAuthTransition();
              navigate('/chat', { replace: true });
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
