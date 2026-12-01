import { motion } from 'motion/react';
import { CarFront, FileCheck2, Headphones, ShieldCheck } from 'lucide-react';

export function AnimatedCarShowcase({ mode }: { mode: 'register' | 'login' }) {
  return (
    <div className="relative hidden lg:flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-900/15 dark:border-amber-200/15 bg-[#0C0A07]/85 backdrop-blur-xl text-stone-100 p-10 min-h-[620px]">
      {/* Architectural golden-hour car photograph backdrop with measured scrim */}
      <img
        src="/src/assets/images/gold_car_backdrop_1796110851253.jpg"
        alt="Luxury touring sedan inside DriveNest golden-hour glass pavilion"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-70"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0806]/95 via-[#0E0B08]/55 to-[#0A0806]/45" />

      {/* Subtle animated champagne-gold route SVG */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 180"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 w-full opacity-55 pointer-events-none"
      >
        <motion.path
          d="M 20 135 Q 190 95 320 118 T 580 86"
          fill="none"
          stroke="url(#goldRouteGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.6, ease: 'easeOut' }}
        />
        <motion.circle
          cx="580"
          cy="86"
          r="5"
          fill="#FBBF24"
          initial={{ scale: 0 }}
          animate={{ scale: [0.9, 1.25, 0.9] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <defs>
          <linearGradient id="goldRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D97706" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="1" />
          </linearGradient>
        </defs>
      </svg>

      {/* Top brand mark */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/gold_concierge_emblem_1796110851147.jpg"
            alt="DriveNest emblem"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl object-cover border border-amber-300/30"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-amber-50">
            DriveNest Support
          </span>
        </div>
        <span className="text-xs text-amber-200/80 font-medium">24/7 Rental Concierge</span>
      </div>

      {/* Bottom editorial value summary */}
      <div className="relative z-10 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="space-y-3"
        >
          <p className="text-xs font-medium tracking-wide text-amber-300">
            {mode === 'register' ? 'Customer Support Portal' : 'Welcome Back to DriveNest'}
          </p>
          <h2 className="font-display text-3xl font-semibold leading-tight text-balance text-white">
            {mode === 'register'
              ? 'Instant answers for every mile of your rental.'
              : 'Your bookings, live fleet availability, and support in one place.'}
          </h2>
          <p className="text-sm text-stone-300 max-w-md leading-relaxed">
            Check real-time vehicle availability, review licence and deposit policies, modify your trip, or reach a specialist whenever you need help.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-amber-200/15">
          <div className="flex items-start gap-2.5">
            <CarFront className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-amber-50">Live Fleet Grounding</p>
              <p className="text-xs text-stone-400">Real availability & daily rates</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <FileCheck2 className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-amber-50">Instant Booking Help</p>
              <p className="text-xs text-stone-400">Extensions, cancellations & docs</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-amber-50">Damage & Roadside</p>
              <p className="text-xs text-stone-400">Upload photos for fast tickets</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Headphones className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-medium text-amber-50">Human Escalation</p>
              <p className="text-xs text-stone-400">Seamless handoff to specialists</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
