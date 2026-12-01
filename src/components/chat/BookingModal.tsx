import React, { useMemo, useState } from 'react';
import { Calendar, Loader2, Shield, X } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { BookingItem, CarItem } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface BookingModalProps {
  car: CarItem;
  onClose: () => void;
  onBooked: (booking: BookingItem) => void;
}

export function BookingModal({ car, onClose, onBooked }: BookingModalProps) {
  const { showToast } = useToast();

  const today = new Date();
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const threeDays = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);

  const [pickupDate, setPickupDate] = useState(tomorrow.toISOString().slice(0, 10));
  const [returnDate, setReturnDate] = useState(threeDays.toISOString().slice(0, 10));
  const [insurancePlan, setInsurancePlan] = useState<'Basic' | 'Comprehensive'>('Basic');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const estimate = useMemo(() => {
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return null;
    }
    const days = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    const insuranceFee = insurancePlan === 'Comprehensive' ? days * 350 : 0;
    const total = days * car.pricePerDay + insuranceFee;
    return { days, insuranceFee, total };
  }, [pickupDate, returnDate, insurancePlan, car.pricePerDay]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!estimate) {
      setError('Return date must be on or after pickup date.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post<{ booking: BookingItem }>('/rental/bookings', {
        carId: car._id,
        pickupDate,
        returnDate,
        insurancePlan,
        notes,
      });
      showToast(`Booking ${res.data.booking.bookingCode} confirmed!`, 'success');
      onBooked(res.data.booking);
    } catch (err) {
      const msg = extractApiError(err, 'Could not complete booking.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
    >
      <div className="max-w-md w-full rounded-3xl border border-amber-900/15 dark:border-amber-200/20 bg-white/85 dark:bg-[#14110D]/85 backdrop-blur-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="booking-modal-title" className="font-display text-lg font-semibold text-stone-900 dark:text-amber-50">
              Book {car.name}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {car.brand} · {car.category} · {formatCurrency(car.pricePerDay, car.currency)}/day
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-amber-200 hover:bg-amber-500/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bk-pickup" className="flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                <Calendar className="w-3.5 h-3.5" />
                Pickup Date
              </label>
              <input
                id="bk-pickup"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                required
                className="w-full rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/75 dark:bg-black/40 px-3 py-2 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label htmlFor="bk-return" className="flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                <Calendar className="w-3.5 h-3.5" />
                Return Date
              </label>
              <input
                id="bk-return"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                required
                className="w-full rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/75 dark:bg-black/40 px-3 py-2 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
              <Shield className="w-3.5 h-3.5" />
              Coverage Plan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Basic', 'Comprehensive'] as const).map((plan) => (
                <button
                  key={plan}
                  type="button"
                  onClick={() => setInsurancePlan(plan)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                    insurancePlan === plan
                      ? 'border-amber-500 bg-amber-500/12 text-amber-800 dark:text-amber-300 font-medium'
                      : 'border-amber-900/15 dark:border-amber-200/15 text-stone-600 dark:text-stone-400'
                  }`}
                >
                  <div>{plan}</div>
                  <div className="text-[11px] opacity-80">
                    {plan === 'Basic' ? 'Included' : `+${formatCurrency(350, car.currency)}/day`}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="bk-notes" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
              Trip Notes (Optional)
            </label>
            <input
              id="bk-notes"
              type="text"
              placeholder="Child seat, airport terminal arrival time…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/75 dark:bg-black/40 px-3 py-2 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-500 dark:placeholder:text-stone-400 outline-none focus:border-amber-500"
            />
          </div>

          {estimate && (
            <div className="rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/50 dark:bg-black/30 p-3.5 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Duration</span>
                <span className="font-mono-tabular font-medium">{estimate.days} days</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Refundable Deposit</span>
                <span className="font-mono-tabular font-medium">
                  {formatCurrency(car.depositAmount, car.currency)}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-amber-900/10 dark:border-amber-200/10 text-sm font-semibold">
                <span>Estimated Total</span>
                <span className="font-mono-tabular text-amber-700 dark:text-amber-300">
                  {formatCurrency(estimate.total, car.currency)}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-amber-900/15 dark:border-amber-200/15 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-amber-500/10 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !estimate}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:opacity-60 text-stone-950 text-sm font-semibold cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
