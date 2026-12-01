import {
  Calendar,
  CarFront,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Ticket,
  XCircle,
} from 'lucide-react';
import type {
  BookingItem,
  CarItem,
  LocationItem,
  PolicyItem,
  RichData,
  SupportTicketItem,
} from '../../types';
import { formatCurrency, formatShortDate, isSafeImageSrc } from '../../utils/formatters';

interface RichResponseCardsProps {
  richData?: RichData;
  onBookCar?: (car: CarItem) => void;
  onCancelBooking?: (bookingCode: string) => void;
  onQuickPrompt?: (text: string) => void;
}

export function RichResponseCards({
  richData,
  onBookCar,
  onCancelBooking,
  onQuickPrompt,
}: RichResponseCardsProps) {
  if (!richData) return null;

  return (
    <div className="mt-3 space-y-3">
      {/* Vehicle Cards */}
      {richData.cars && richData.cars.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {richData.cars.map((car) => {
            const locName =
              typeof car.location === 'object' && car.location
                ? `${car.location.city} · ${car.location.name}`
                : '';

            return (
              <div
                key={car._id}
                className="rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-black/35 backdrop-blur-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {isSafeImageSrc(car.imageUrl) ? (
                    <img
                      src={car.imageUrl}
                      alt={car.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-32 object-cover"
                    />
                  ) : (
                    <div className="w-full h-24 bg-gradient-to-br from-[#1C160D] to-[#2B2011] flex items-center justify-center text-amber-300/85">
                      <CarFront className="w-9 h-9" />
                    </div>
                  )}

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display font-semibold text-sm text-stone-900 dark:text-amber-50">
                          {car.name}
                        </h4>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {car.brand} · {car.category} · {car.seats} seats
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-tabular font-semibold text-sm text-amber-700 dark:text-amber-300">
                          {formatCurrency(car.pricePerDay, car.currency)}
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">per day</p>
                      </div>
                    </div>

                    <p className="text-xs text-stone-600 dark:text-stone-300">
                      {car.transmission} · {car.fuelType} · Deposit {formatCurrency(car.depositAmount, car.currency)}
                    </p>

                    {locName && (
                      <p className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                        <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="truncate">{locName}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center justify-between gap-2">
                  <span className="text-xs text-stone-500 dark:text-stone-400 font-mono-tabular">
                    {car.availableCount} available
                  </span>
                  <button
                    type="button"
                    onClick={() => onBookCar?.(car)}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-stone-950 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                  >
                    Book now
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Summary Cards */}
      {richData.bookings && richData.bookings.length > 0 && (
        <div className="space-y-2.5">
          {richData.bookings.map((b: BookingItem) => {
            const carName = typeof b.car === 'object' && b.car ? b.car.name : 'Booked Vehicle';
            const pickupCity =
              typeof b.pickupLocation === 'object' && b.pickupLocation ? b.pickupLocation.name : '';
            const isCancelled = b.status === 'cancelled';

            return (
              <div
                key={b._id}
                className="rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-black/35 backdrop-blur-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isCancelled ? (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    )}
                    <span className="font-mono-tabular text-xs font-semibold text-stone-900 dark:text-amber-50">
                      {b.bookingCode}
                    </span>
                    <span className="text-xs text-stone-500 dark:text-stone-400 capitalize">
                      · {b.status}
                    </span>
                  </div>
                  <span className="font-mono-tabular text-sm font-semibold text-amber-700 dark:text-amber-300">
                    {formatCurrency(b.totalAmount, b.currency)}
                  </span>
                </div>

                <div className="text-xs text-stone-600 dark:text-stone-300 space-y-1">
                  <p className="font-medium text-stone-900 dark:text-stone-100">{carName}</p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="font-mono-tabular">
                      {formatShortDate(b.pickupDate)} — {formatShortDate(b.returnDate)} ({b.totalDays} days)
                    </span>
                  </p>
                  {pickupCity && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{pickupCity}</span>
                    </p>
                  )}
                </div>

                {!isCancelled && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onQuickPrompt?.(`I want to extend my booking ${b.bookingCode}`)}
                      className="px-3 py-1.5 rounded-xl border border-amber-900/15 dark:border-amber-200/15 text-xs font-medium hover:bg-amber-500/10 transition-colors cursor-pointer"
                    >
                      Extend trip
                    </button>
                    <button
                      type="button"
                      onClick={() => onCancelBooking?.(b.bookingCode)}
                      className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      Cancel booking
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Support Ticket Card */}
      {richData.ticket && (
        <TicketCard ticket={richData.ticket as SupportTicketItem} />
      )}

      {/* Policies Card */}
      {richData.policies && richData.policies.length > 0 && (
        <div className="space-y-2">
          {richData.policies.map((pol: PolicyItem) => (
            <div
              key={pol._id}
              className="rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-black/35 backdrop-blur-xl p-3.5"
            >
              <div className="flex items-center gap-2 mb-1">
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <h4 className="text-xs font-semibold text-stone-900 dark:text-amber-50">{pol.title}</h4>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">{pol.summary}</p>
            </div>
          ))}
        </div>
      )}

      {/* Locations Card */}
      {richData.locations && richData.locations.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {richData.locations.map((loc: LocationItem) => (
            <div
              key={loc._id}
              className="rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-black/35 backdrop-blur-xl p-3.5 space-y-1"
            >
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-xs font-semibold text-stone-900 dark:text-amber-50">
                  {loc.name} · {loc.city}
                </p>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300">{loc.address}</p>
              <p className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                <Clock className="w-3 h-3 shrink-0" />
                <span>{loc.hours} · {loc.phone}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TicketCard({ ticket }: { ticket: SupportTicketItem }) {
  return (
    <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="font-mono-tabular text-xs font-semibold text-stone-900 dark:text-amber-50">
            {ticket.ticketCode}
          </span>
        </div>
        <span className="text-xs font-medium text-amber-800 dark:text-amber-300 capitalize">
          {ticket.status.replace('_', ' ')} · {ticket.priority}
        </span>
      </div>
      <p className="text-sm font-medium text-stone-900 dark:text-amber-50">{ticket.subject}</p>
      <p className="text-xs text-stone-600 dark:text-stone-300">{ticket.description}</p>
    </div>
  );
}
