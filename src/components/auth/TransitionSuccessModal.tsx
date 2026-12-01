import { useEffect } from 'react';
import { motion } from 'motion/react';
import { Check, ShieldCheck, Unlock } from 'lucide-react';

interface TransitionSuccessModalProps {
  variant: 'registration' | 'login';
  userName?: string;
  onComplete: () => void;
  durationMs?: number;
}

const BURST_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function TransitionSuccessModal({
  variant,
  userName,
  onComplete,
  durationMs = 2500,
}: TransitionSuccessModalProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onComplete();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onComplete]);

  const isRegistration = variant === 'registration';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="transition-heading"
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/75 backdrop-blur-xl"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-w-md w-full rounded-3xl border border-amber-200/20 bg-[#14110D]/80 backdrop-blur-2xl p-10 text-center shadow-2xl overflow-hidden"
      >
        {/* Ambient golden glow */}
        <div
          aria-hidden="true"
          className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl opacity-25 pointer-events-none bg-amber-400"
        />

        <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-6">
          {isRegistration ? (
            <>
              {/* Champagne gold & ivory confetti burst */}
              {BURST_ANGLES.map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const x = Math.cos(rad) * 58;
                const y = Math.sin(rad) * 58;
                const colorClass =
                  idx % 3 === 0
                    ? 'bg-amber-300'
                    : idx % 3 === 1
                      ? 'bg-yellow-500'
                      : 'bg-amber-100';
                return (
                  <motion.span
                    key={deg}
                    aria-hidden="true"
                    initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                    animate={{ x, y, scale: [0, 1.2, 0.6], opacity: [1, 1, 0] }}
                    transition={{ duration: 1.1, delay: 0.15, ease: 'easeOut' }}
                    className={`absolute w-2 h-2 rounded-full ${colorClass}`}
                  />
                );
              })}

              {/* Animated Brushed Gold Checkmark */}
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 flex items-center justify-center shadow-[0_0_40px_rgba(245,158,11,0.4)]"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.18, type: 'spring', stiffness: 300, damping: 18 }}
                >
                  <Check className="w-10 h-10 text-stone-950 stroke-[3]" />
                </motion.div>
              </motion.div>
            </>
          ) : (
            <>
              {/* Golden scanning-ring effect for Access Granted */}
              <motion.div
                aria-hidden="true"
                initial={{ scale: 0.7, opacity: 0.9 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-2 rounded-full border-2 border-amber-300/70"
              />
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-1 rounded-full border-2 border-transparent border-t-amber-300 border-r-yellow-500"
              />
              <motion.div
                initial={{ scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 240, damping: 18 }}
                className="relative w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 flex items-center justify-center shadow-[0_0_40px_rgba(245,158,11,0.4)]"
              >
                <ShieldCheck className="w-10 h-10 text-stone-950" />
                <motion.span
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.35 }}
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-stone-950 border border-amber-300/60 text-amber-300 flex items-center justify-center shadow-md"
                >
                  <Unlock className="w-3.5 h-3.5" />
                </motion.span>
              </motion.div>
            </>
          )}
        </div>

        <h2 id="transition-heading" className="font-display text-2xl font-semibold text-amber-50 mb-2">
          {isRegistration ? 'Registration Successful' : 'Access Granted'}
        </h2>
        <p className="text-sm text-stone-300 mb-7">
          {isRegistration
            ? `Your DriveNest Support account${userName ? ` for ${userName}` : ''} is ready.`
            : `Welcome back${userName ? `, ${userName}` : ''}. Your personal rental concierge is ready.`}
        </p>

        {/* Smooth 2.5s progress indicator */}
        <div className="space-y-2">
          <div className="h-1.5 w-full rounded-full bg-stone-800/80 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: durationMs / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full bg-gradient-to-r from-amber-300 via-yellow-500 to-amber-600"
            />
          </div>
          <p className="text-xs text-stone-400">
            {isRegistration ? 'Redirecting to login…' : 'Redirecting to your assistant…'}
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
