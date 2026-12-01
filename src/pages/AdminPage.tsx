import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CarFront,
  FileText,
  HelpCircle,
  Loader2,
  MapPin,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Ticket,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { api, extractApiError } from '../services/api';
import type {
  CarItem,
  FAQItem,
  LocationItem,
  PolicyItem,
  SupportTicketItem,
} from '../types';
import { formatCurrency, formatShortDate } from '../utils/formatters';

type AdminTab = 'cars' | 'locations' | 'policies' | 'faqs' | 'tickets';

export default function AdminPage() {
  const { user, hasAdmin, requiresSetupCode, claimAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('locations');
  const [loading, setLoading] = useState(true);
  const [setupCode, setSetupCode] = useState('');
  const [claiming, setClaiming] = useState(false);

  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [cars, setCars] = useState<CarItem[]>([]);
  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);

  // Form states
  const [locForm, setLocForm] = useState({
    name: '',
    city: '',
    address: '',
    phone: '',
    hours: '07:00 – 23:00',
    pickupInstructions: '',
    isAirport: false,
  });

  const [carForm, setCarForm] = useState({
    name: '',
    brand: '',
    category: 'SUV' as CarItem['category'],
    seats: 5,
    transmission: 'Automatic' as CarItem['transmission'],
    fuelType: 'Petrol' as CarItem['fuelType'],
    pricePerDay: 2800,
    depositAmount: 5000,
    mileageLimitKmPerDay: 250,
    extraKmFee: 12,
    locationId: '',
    availableCount: 3,
    featuresText: 'GPS, Bluetooth, Backup Camera',
  });

  const [policyForm, setPolicyForm] = useState({
    title: '',
    category: 'documents',
    summary: '',
    details: '',
  });

  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    category: 'General',
  });

  const loadOverview = useCallback(async () => {
    if (user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get<{
        cars: CarItem[];
        locations: LocationItem[];
        policies: PolicyItem[];
        faqs: FAQItem[];
        tickets: SupportTicketItem[];
      }>('/admin/overview');
      setLocations(res.data.locations);
      setCars(res.data.cars);
      setPolicies(res.data.policies);
      setFaqs(res.data.faqs);
      setTickets(res.data.tickets);
      if (res.data.locations.length > 0 && !carForm.locationId) {
        setCarForm((prev) => ({ ...prev, locationId: res.data.locations[0]._id }));
      }
    } catch (err) {
      showToast(extractApiError(err, 'Failed to load management data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [user?.role, carForm.locationId, showToast]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaiming(true);
    try {
      await claimAdmin(setupCode || undefined);
      showToast('Business owner access enabled!', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not verify admin access.'), 'error');
    } finally {
      setClaiming(false);
    }
  };

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ location: LocationItem }>('/admin/locations', locForm);
      setLocations((prev) => [...prev, res.data.location]);
      setCarForm((prev) => ({ ...prev, locationId: prev.locationId || res.data.location._id }));
      setLocForm({ name: '', city: '', address: '', phone: '', hours: '07:00 – 23:00', pickupInstructions: '', isAirport: false });
      showToast('Pickup location added.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not add location.'), 'error');
    }
  };

  const handleAddCar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ car: CarItem }>('/admin/cars', {
        ...carForm,
        features: carForm.featuresText.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setCars((prev) => [...prev, res.data.car]);
      setCarForm((prev) => ({ ...prev, name: '', brand: '' }));
      showToast('Vehicle added to live fleet.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not add vehicle.'), 'error');
    }
  };

  const handleAddPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ policy: PolicyItem }>('/admin/policies', policyForm);
      setPolicies((prev) => [...prev, res.data.policy]);
      setPolicyForm({ title: '', category: 'documents', summary: '', details: '' });
      showToast('Policy saved.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not save policy.'), 'error');
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ faq: FAQItem }>('/admin/faqs', faqForm);
      setFaqs((prev) => [...prev, res.data.faq]);
      setFaqForm({ question: '', answer: '', category: 'General' });
      showToast('FAQ added.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not add FAQ.'), 'error');
    }
  };

  const handleUpdateTicket = async (id: string, status: SupportTicketItem['status']) => {
    try {
      const res = await api.patch<{ ticket: SupportTicketItem }>(`/admin/tickets/${id}`, { status });
      setTickets((prev) => prev.map((t) => (t._id === id ? res.data.ticket : t)));
      showToast(`Ticket updated to ${status.replace('_', ' ')}.`, 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update ticket.'), 'error');
    }
  };

  const handleDelete = async (endpoint: string, onSuccess: () => void) => {
    try {
      await api.delete(endpoint);
      onSuccess();
      showToast('Removed successfully.', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Could not remove item.'), 'error');
    }
  };

  const glassPanel =
    'rounded-3xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl shadow-[0_12px_36px_-12px_rgba(28,22,12,0.12)] dark:shadow-[0_16px_44px_-14px_rgba(0,0,0,0.55)]';
  const glassCard =
    'rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl';
  const inputCls =
    'w-full rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/60 dark:bg-black/35 px-3.5 py-2 text-sm text-stone-900 dark:text-amber-50 placeholder:text-stone-400 dark:placeholder:text-stone-500 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all';
  const selectCls =
    'rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/60 dark:bg-black/35 px-2.5 py-2 text-xs text-stone-900 dark:text-amber-50 outline-none focus:border-amber-500 transition-all';
  const goldBtnCls =
    'w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 disabled:opacity-50 text-stone-950 text-sm font-semibold py-2.5 shadow-sm shadow-amber-900/15 transition-all cursor-pointer';

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-[#FAF7F0] via-[#F4EEE2] to-[#EFE7D6] dark:from-[#090806] dark:via-[#120F0B] dark:to-[#080705] text-stone-900 dark:text-stone-100 transition-colors duration-300">
      {/* Subtle fixed golden-hour automotive backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <img
          src="/src/assets/images/gold_car_backdrop_1796110851253.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-[0.08] dark:opacity-[0.14] scale-105"
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.08),transparent_65%)]" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-amber-900/15 dark:border-amber-200/15 bg-white/50 dark:bg-[#120F0B]/55 backdrop-blur-2xl px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Link
              to="/chat"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 hover:text-amber-700 dark:hover:text-amber-300 whitespace-nowrap transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Chat
            </Link>
            <h1 className="font-display text-lg font-semibold text-stone-900 dark:text-amber-50 whitespace-nowrap">
              Fleet &amp; Policy Manager
            </h1>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/60 dark:bg-white/5 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-stone-700" />}
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {user?.role !== 'admin' ? (
          /* First-Run Business Owner / Admin Access Claim */
          <div className={`max-w-lg mx-auto ${glassPanel} p-8 space-y-5`}>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/25 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-amber-50 mb-1.5">
                Business Owner Setup
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {requiresSetupCode
                  ? 'Enter your administrator setup code from the server environment to manage real cars, locations, policies, and escalated customer tickets.'
                  : hasAdmin
                    ? 'An administrator account is already active. Contact the business owner or configure ADMIN_SETUP_CODE to elevate this account.'
                    : 'No administrator has been claimed yet. Claim business owner access on your account to add real rental inventory, pickup hubs, policies, and FAQs.'}
              </p>
            </div>

            {(requiresSetupCode || !hasAdmin) && (
              <form onSubmit={handleClaimAdmin} className="space-y-4">
                {requiresSetupCode && (
                  <div>
                    <label htmlFor="admin-code" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5">
                      Administrator Setup Code
                    </label>
                    <input
                      id="admin-code"
                      type="password"
                      value={setupCode}
                      onChange={(e) => setSetupCode(e.target.value)}
                      required
                      placeholder="Enter setup code"
                      className={inputCls}
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={claiming}
                  className={`${goldBtnCls} rounded-2xl py-3 px-5`}
                >
                  {claiming && <Loader2 className="w-4 h-4 animate-spin" />}
                  Enable Fleet &amp; Policy Manager
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Segmented Tab Controls */}
            <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl w-fit">
              {(
                [
                  { id: 'locations', label: 'Locations', count: locations.length, icon: MapPin },
                  { id: 'cars', label: 'Vehicles', count: cars.length, icon: CarFront },
                  { id: 'policies', label: 'Policies', count: policies.length, icon: FileText },
                  { id: 'faqs', label: 'FAQs', count: faqs.length, icon: HelpCircle },
                  { id: 'tickets', label: 'Tickets', count: tickets.length, icon: Ticket },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 text-stone-950 font-semibold shadow-sm'
                        : 'text-stone-600 dark:text-stone-300 hover:bg-amber-500/10 hover:text-amber-800 dark:hover:text-amber-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    <span className="font-mono-tabular opacity-80">({item.count})</span>
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div className="h-48 rounded-3xl bg-white/40 dark:bg-white/5 border border-amber-900/10 dark:border-amber-200/10 backdrop-blur-xl animate-pulse" />
            ) : (
              <>
                {/* LOCATIONS TAB */}
                {tab === 'locations' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={handleAddLocation} className={`${glassPanel} p-6 space-y-3.5 h-fit`}>
                      <h2 className="font-display text-base font-semibold text-stone-900 dark:text-amber-50">
                        Add Pickup Location
                      </h2>
                      <input
                        type="text"
                        required
                        placeholder="Hub Name (e.g. Kempegowda Airport T1)"
                        value={locForm.name}
                        onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        type="text"
                        required
                        placeholder="City (e.g. Bengaluru)"
                        value={locForm.city}
                        onChange={(e) => setLocForm({ ...locForm, city: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        type="text"
                        required
                        placeholder="Street Address"
                        value={locForm.address}
                        onChange={(e) => setLocForm({ ...locForm, address: e.target.value })}
                        className={inputCls}
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Desk Phone"
                          value={locForm.phone}
                          onChange={(e) => setLocForm({ ...locForm, phone: e.target.value })}
                          className={inputCls}
                        />
                        <input
                          type="text"
                          required
                          placeholder="Hours"
                          value={locForm.hours}
                          onChange={(e) => setLocForm({ ...locForm, hours: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={locForm.isAirport}
                          onChange={(e) => setLocForm({ ...locForm, isAirport: e.target.checked })}
                          className="accent-amber-500"
                        />
                        Airport Terminal Desk
                      </label>
                      <button type="submit" className={goldBtnCls}>
                        <Plus className="w-4 h-4" />
                        Save Location
                      </button>
                    </form>

                    <div className="lg:col-span-2 space-y-3">
                      {locations.length === 0 ? (
                        <EmptyPanel
                          title="No pickup locations yet"
                          subtitle="Add your first rental branch or airport desk so customers can search vehicles by city."
                        />
                      ) : (
                        locations.map((loc) => (
                          <div key={loc._id} className={`${glassCard} p-4 flex items-start justify-between gap-4`}>
                            <div>
                              <h3 className="text-sm font-semibold text-stone-900 dark:text-amber-50">
                                {loc.name} · {loc.city}
                              </h3>
                              <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">{loc.address}</p>
                              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                                {loc.hours} · {loc.phone} {loc.isAirport ? '· Airport Desk' : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDelete(`/admin/locations/${loc._id}`, () =>
                                  setLocations((prev) => prev.filter((l) => l._id !== loc._id))
                                )
                              }
                              aria-label={`Delete ${loc.name}`}
                              className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* VEHICLES TAB */}
                {tab === 'cars' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={handleAddCar} className={`${glassPanel} p-6 space-y-3 h-fit`}>
                      <h2 className="font-display text-base font-semibold text-stone-900 dark:text-amber-50">
                        Add Rental Vehicle
                      </h2>
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          placeholder="Model (e.g. Creta SX)"
                          value={carForm.name}
                          onChange={(e) => setCarForm({ ...carForm, name: e.target.value })}
                          className={inputCls}
                        />
                        <input
                          type="text"
                          required
                          placeholder="Brand (e.g. Hyundai)"
                          value={carForm.brand}
                          onChange={(e) => setCarForm({ ...carForm, brand: e.target.value })}
                          className={inputCls}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <select
                          aria-label="Category"
                          value={carForm.category}
                          onChange={(e) => setCarForm({ ...carForm, category: e.target.value as CarItem['category'] })}
                          className={selectCls}
                        >
                          {['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Electric', 'Van'].map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                        <select
                          aria-label="Transmission"
                          value={carForm.transmission}
                          onChange={(e) =>
                            setCarForm({ ...carForm, transmission: e.target.value as CarItem['transmission'] })
                          }
                          className={selectCls}
                        >
                          <option value="Automatic">Automatic</option>
                          <option value="Manual">Manual</option>
                        </select>
                        <select
                          aria-label="Fuel type"
                          value={carForm.fuelType}
                          onChange={(e) => setCarForm({ ...carForm, fuelType: e.target.value as CarItem['fuelType'] })}
                          className={selectCls}
                        >
                          {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                            Price / Day (INR)
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={carForm.pricePerDay}
                            onChange={(e) => setCarForm({ ...carForm, pricePerDay: Number(e.target.value) })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                            Deposit (INR)
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={carForm.depositAmount}
                            onChange={(e) => setCarForm({ ...carForm, depositAmount: Number(e.target.value) })}
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">Seats</label>
                          <input
                            type="number"
                            min={2}
                            max={12}
                            required
                            value={carForm.seats}
                            onChange={(e) => setCarForm({ ...carForm, seats: Number(e.target.value) })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                            Units Available
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={carForm.availableCount}
                            onChange={(e) => setCarForm({ ...carForm, availableCount: Number(e.target.value) })}
                            className={inputCls}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">Pickup Hub</label>
                        <select
                          required
                          value={carForm.locationId}
                          onChange={(e) => setCarForm({ ...carForm, locationId: e.target.value })}
                          className={`${inputCls} py-2`}
                        >
                          <option value="">Select location…</option>
                          {locations.map((l) => (
                            <option key={l._id} value={l._id}>
                              {l.name} ({l.city})
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={locations.length === 0}
                        className={goldBtnCls}
                      >
                        <Plus className="w-4 h-4" />
                        Add Vehicle
                      </button>
                      {locations.length === 0 && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300">Add a pickup location first.</p>
                      )}
                    </form>

                    <div className="lg:col-span-2 space-y-3">
                      {cars.length === 0 ? (
                        <EmptyPanel
                          title="No vehicles in fleet yet"
                          subtitle="Add real vehicles with pricing and pickup locations so DriveNest Assistant can quote and book them."
                        />
                      ) : (
                        cars.map((car) => (
                          <div key={car._id} className={`${glassCard} p-4 flex items-center justify-between gap-4`}>
                            <div>
                              <h3 className="text-sm font-semibold text-stone-900 dark:text-amber-50">
                                {car.brand} {car.name}
                              </h3>
                              <p className="text-xs text-stone-500 dark:text-stone-400">
                                {car.category} · {car.seats} seats · {car.transmission} · {car.fuelType}
                              </p>
                              <p className="text-xs font-mono-tabular font-medium text-amber-700 dark:text-amber-300 mt-1">
                                {formatCurrency(car.pricePerDay, car.currency)}/day · Deposit{' '}
                                {formatCurrency(car.depositAmount, car.currency)} · {car.availableCount} units
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDelete(`/admin/cars/${car._id}`, () =>
                                  setCars((prev) => prev.filter((c) => c._id !== car._id))
                                )
                              }
                              aria-label={`Delete ${car.name}`}
                              className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* POLICIES TAB */}
                {tab === 'policies' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={handleAddPolicy} className={`${glassPanel} p-6 space-y-3 h-fit`}>
                      <h2 className="font-display text-base font-semibold text-stone-900 dark:text-amber-50">
                        Add Official Policy
                      </h2>
                      <input
                        type="text"
                        required
                        placeholder="Policy Title"
                        value={policyForm.title}
                        onChange={(e) => setPolicyForm({ ...policyForm, title: e.target.value })}
                        className={inputCls}
                      />
                      <select
                        aria-label="Policy category"
                        value={policyForm.category}
                        onChange={(e) => setPolicyForm({ ...policyForm, category: e.target.value })}
                        className={inputCls}
                      >
                        {[
                          'documents',
                          'age',
                          'insurance',
                          'fuel_mileage',
                          'cancellation',
                          'late_return',
                          'payment',
                          'damage',
                          'loyalty',
                          'general',
                        ].map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Short 1-line summary"
                        value={policyForm.summary}
                        onChange={(e) => setPolicyForm({ ...policyForm, summary: e.target.value })}
                        className={inputCls}
                      />
                      <textarea
                        rows={4}
                        required
                        placeholder="Exact fees, rules, and terms…"
                        value={policyForm.details}
                        onChange={(e) => setPolicyForm({ ...policyForm, details: e.target.value })}
                        className={inputCls}
                      />
                      <button type="submit" className={goldBtnCls}>
                        <Plus className="w-4 h-4" />
                        Save Policy
                      </button>
                    </form>

                    <div className="lg:col-span-2 space-y-3">
                      {policies.length === 0 ? (
                        <EmptyPanel
                          title="No policies published yet"
                          subtitle="Add driving licence, deposit, insurance, fuel, and cancellation rules here."
                        />
                      ) : (
                        policies.map((p) => (
                          <div key={p._id} className={`${glassCard} p-4 flex items-start justify-between gap-4`}>
                            <div className="space-y-1">
                              <p className="text-xs font-medium text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                                {p.category.replace('_', ' ')}
                              </p>
                              <h3 className="text-sm font-semibold text-stone-900 dark:text-amber-50">{p.title}</h3>
                              <p className="text-xs text-stone-600 dark:text-stone-300">{p.summary}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDelete(`/admin/policies/${p._id}`, () =>
                                  setPolicies((prev) => prev.filter((item) => item._id !== p._id))
                                )
                              }
                              aria-label={`Delete ${p.title}`}
                              className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* FAQS TAB */}
                {tab === 'faqs' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={handleAddFaq} className={`${glassPanel} p-6 space-y-3 h-fit`}>
                      <h2 className="font-display text-base font-semibold text-stone-900 dark:text-amber-50">Add FAQ</h2>
                      <input
                        type="text"
                        required
                        placeholder="Category (e.g. Payments, Mileage)"
                        value={faqForm.category}
                        onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
                        className={inputCls}
                      />
                      <input
                        type="text"
                        required
                        placeholder="Customer Question"
                        value={faqForm.question}
                        onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
                        className={inputCls}
                      />
                      <textarea
                        rows={4}
                        required
                        placeholder="Official Answer"
                        value={faqForm.answer}
                        onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
                        className={inputCls}
                      />
                      <button type="submit" className={goldBtnCls}>
                        <Plus className="w-4 h-4" />
                        Save FAQ
                      </button>
                    </form>

                    <div className="lg:col-span-2 space-y-3">
                      {faqs.length === 0 ? (
                        <EmptyPanel
                          title="No FAQs added yet"
                          subtitle="Publish common customer questions so the AI assistant can cite them accurately."
                        />
                      ) : (
                        faqs.map((f) => (
                          <div key={f._id} className={`${glassCard} p-4 flex items-start justify-between gap-4`}>
                            <div className="space-y-1">
                              <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">{f.category}</p>
                              <h3 className="text-sm font-semibold text-stone-900 dark:text-amber-50">{f.question}</h3>
                              <p className="text-xs text-stone-600 dark:text-stone-300">{f.answer}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDelete(`/admin/faqs/${f._id}`, () =>
                                  setFaqs((prev) => prev.filter((item) => item._id !== f._id))
                                )
                              }
                              aria-label={`Delete ${f.question}`}
                              className="p-2 rounded-xl text-stone-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* TICKETS TAB */}
                {tab === 'tickets' && (
                  <div className="space-y-3">
                    {tickets.length === 0 ? (
                      <EmptyPanel
                        title="No support tickets yet"
                        subtitle="Customer escalations, damage reports, and human-agent handoffs will appear here."
                      />
                    ) : (
                      tickets.map((t) => (
                        <div
                          key={t._id}
                          className={`${glassCard} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono-tabular font-semibold text-amber-700 dark:text-amber-300">
                                {t.ticketCode}
                              </span>
                              <span>·</span>
                              <span className="capitalize">{t.category.replace('_', ' ')}</span>
                              <span>·</span>
                              <span className="capitalize text-amber-700 dark:text-amber-300">
                                {t.priority} priority
                              </span>
                              <span>·</span>
                              <span className="font-mono-tabular text-stone-500 dark:text-stone-400">
                                {formatShortDate(t.createdAt)}
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-stone-900 dark:text-amber-50">{t.subject}</h3>
                            <p className="text-xs text-stone-600 dark:text-stone-300">{t.description}</p>
                            {typeof t.user === 'object' && t.user && (
                              <p className="text-xs text-stone-500 dark:text-stone-400">
                                Customer: {t.user.fullName} ({t.user.email})
                              </p>
                            )}
                          </div>

                          <select
                            aria-label={`Status for ${t.ticketCode}`}
                            value={t.status}
                            onChange={(e) =>
                              void handleUpdateTicket(t._id, e.target.value as SupportTicketItem['status'])
                            }
                            className="rounded-xl border border-amber-900/15 dark:border-amber-200/15 bg-white/70 dark:bg-black/40 px-3 py-2 text-xs font-medium text-stone-900 dark:text-amber-50 shrink-0 outline-none focus:border-amber-500"
                          >
                            <option value="open">Open</option>
                            <option value="escalated_human">Escalated to Human</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function EmptyPanel({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="rounded-3xl border border-amber-900/15 dark:border-amber-200/15 bg-white/55 dark:bg-[#14110D]/55 backdrop-blur-2xl overflow-hidden">
      <div className="relative h-44 w-full">
        <img
          src="/src/assets/images/gold_showroom_bay_1796110852808.jpg"
          alt="DriveNest luxury showroom bay"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#100D08]/90 via-[#100D08]/35 to-transparent" />
        <div className="absolute bottom-4 left-6 right-6 text-white">
          <h3 className="font-display text-base font-semibold text-amber-50">{title}</h3>
          <p className="text-xs text-stone-200 mt-0.5">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}
