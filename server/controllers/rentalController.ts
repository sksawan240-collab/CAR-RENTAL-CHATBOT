import type { Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import { dataStore } from '../services/dataStore';
import { calculateRentalQuote, generateReferenceCode } from '../utils/rentalMath';

export async function listCars(req: Request, res: Response): Promise<void> {
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const fuelType = typeof req.query.fuelType === 'string' ? req.query.fuelType : undefined;
  const maxPricePerDay = req.query.maxPricePerDay ? Number(req.query.maxPricePerDay) : undefined;
  const seats = req.query.seats ? Number(req.query.seats) : undefined;

  const cars = await dataStore.searchCars({
    category,
    city,
    fuelType,
    maxPricePerDay: Number.isFinite(maxPricePerDay) ? maxPricePerDay : undefined,
    seats: Number.isFinite(seats) ? seats : undefined,
  });
  res.json({ cars });
}

export async function listLocations(req: Request, res: Response): Promise<void> {
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const locations = await dataStore.listLocations(city);
  res.json({ locations });
}

export async function listMyBookings(req: Request, res: Response): Promise<void> {
  const bookings = await dataStore.listUserBookings(req.authUser!.id);
  res.json({ bookings });
}

export async function createBooking(req: Request, res: Response): Promise<void> {
  const userId = req.authUser!.id;
  const { carId, pickupLocationId, dropoffLocationId, pickupDate, returnDate, insurancePlan, notes } = req.body as {
    carId: string;
    pickupLocationId?: string;
    dropoffLocationId?: string;
    pickupDate: string;
    returnDate: string;
    insurancePlan?: 'Basic' | 'Comprehensive';
    notes?: string;
  };

  const car = await dataStore.findCarById(carId);
  if (!car) {
    throw new AppError('Vehicle not found.', 404);
  }
  if (!car.isAvailable || car.availableCount <= 0) {
    throw new AppError('This vehicle is currently unavailable for booking.', 409);
  }

  const plan = insurancePlan === 'Comprehensive' ? 'Comprehensive' : 'Basic';
  let quote;
  try {
    quote = calculateRentalQuote({
      pricePerDay: car.pricePerDay,
      depositAmount: car.depositAmount,
      pickupDate,
      returnDate,
      insurancePlan: plan,
    });
  } catch (err) {
    throw new AppError(err instanceof Error ? err.message : 'Invalid booking dates.', 400);
  }

  const defaultLoc = typeof car.location === 'object' ? car.location._id : car.location;
  let resolvedPickup = defaultLoc;
  if (pickupLocationId) {
    const loc = await dataStore.findLocationById(pickupLocationId);
    if (!loc) throw new AppError('Pickup location not found.', 400);
    resolvedPickup = loc._id;
  }
  let resolvedDropoff = resolvedPickup;
  if (dropoffLocationId) {
    const loc = await dataStore.findLocationById(dropoffLocationId);
    if (!loc) throw new AppError('Drop-off location not found.', 400);
    resolvedDropoff = loc._id;
  }

  const booking = await dataStore.createBooking({
    bookingCode: generateReferenceCode('DN-BK'),
    user: userId,
    car: car._id,
    pickupLocation: resolvedPickup,
    dropoffLocation: resolvedDropoff,
    pickupDate: new Date(pickupDate).toISOString(),
    returnDate: new Date(returnDate).toISOString(),
    totalDays: quote.totalDays,
    totalAmount: quote.totalAmount,
    depositPaid: quote.depositAmount,
    currency: car.currency || 'INR',
    insurancePlan: plan,
    status: 'confirmed',
    notes: notes?.trim() || '',
  });

  res.status(201).json({ booking, quote });
}

export async function cancelMyBooking(req: Request, res: Response): Promise<void> {
  const bookingCode = String(req.params.bookingCode);
  const updated = await dataStore.updateUserBooking(req.authUser!.id, bookingCode, {
    status: 'cancelled',
  });
  if (!updated) {
    throw new AppError('Booking not found for your account.', 404);
  }
  res.json({ booking: updated });
}

export async function listPoliciesAndFAQs(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const [policies, faqs] = await Promise.all([
    dataStore.searchPolicies({ query: q, category }),
    dataStore.searchFAQs({ query: q, category }),
  ]);
  res.json({ policies, faqs });
}

export async function listMyTickets(req: Request, res: Response): Promise<void> {
  const tickets = await dataStore.listTickets({ userId: req.authUser!.id });
  res.json({ tickets });
}

export async function createTicket(req: Request, res: Response): Promise<void> {
  const { subject, description, category, priority, escalateToHuman, conversationId } = req.body as {
    subject: string;
    description: string;
    category?: 'booking' | 'payment' | 'damage' | 'accident' | 'policy' | 'human_handoff' | 'other';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    escalateToHuman?: boolean;
    conversationId?: string;
  };

  const escalate = Boolean(escalateToHuman) || category === 'human_handoff';
  const ticket = await dataStore.createTicket({
    ticketCode: generateReferenceCode('DN-TK'),
    user: req.authUser!.id,
    conversation: conversationId,
    subject: subject.trim(),
    description: description.trim(),
    category: category || 'other',
    priority: priority || (escalate ? 'high' : 'medium'),
    status: escalate ? 'escalated_human' : 'open',
    escalatedToHuman: escalate,
    damageAttachments: [],
    adminNotes: '',
  });

  res.status(201).json({ ticket });
}
