import type { Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import type { CarCategory, PolicyCategory } from '../models';
import { dataStore } from '../services/dataStore';

export async function getAdminOverview(_req: Request, res: Response): Promise<void> {
  const [cars, locations, policies, faqs, tickets] = await Promise.all([
    dataStore.searchCars({ includeUnavailable: true }),
    dataStore.listLocations(),
    dataStore.searchPolicies({}),
    dataStore.searchFAQs({}),
    dataStore.listTickets({}),
  ]);
  res.json({ cars, locations, policies, faqs, tickets });
}

export async function addLocation(req: Request, res: Response): Promise<void> {
  const { name, city, address, phone, hours, pickupInstructions, isAirport } = req.body as {
    name: string;
    city: string;
    address: string;
    phone: string;
    hours: string;
    pickupInstructions?: string;
    isAirport?: boolean;
  };
  const location = await dataStore.createLocation({
    name: name.trim(),
    city: city.trim(),
    address: address.trim(),
    phone: phone.trim(),
    hours: hours.trim(),
    pickupInstructions: pickupInstructions?.trim() || '',
    isAirport: Boolean(isAirport),
    isActive: true,
  });
  res.status(201).json({ location });
}

export async function removeLocation(req: Request, res: Response): Promise<void> {
  const ok = await dataStore.deleteLocation(String(req.params.id));
  if (!ok) throw new AppError('Location not found.', 404);
  res.json({ message: 'Location deleted.' });
}

export async function addCar(req: Request, res: Response): Promise<void> {
  const {
    name,
    brand,
    category,
    seats,
    transmission,
    fuelType,
    pricePerDay,
    currency,
    depositAmount,
    mileageLimitKmPerDay,
    extraKmFee,
    locationId,
    imageUrl,
    availableCount,
    features,
  } = req.body as {
    name: string;
    brand: string;
    category: CarCategory;
    seats: number;
    transmission: 'Automatic' | 'Manual';
    fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
    pricePerDay: number;
    currency?: string;
    depositAmount: number;
    mileageLimitKmPerDay?: number;
    extraKmFee?: number;
    locationId: string;
    imageUrl?: string;
    availableCount?: number;
    features?: string[];
  };

  const existingLoc = await dataStore.findLocationById(locationId);
  if (!existingLoc) {
    throw new AppError('Selected pickup location was not found.', 400);
  }

  const car = await dataStore.createCar({
    name: name.trim(),
    brand: brand.trim(),
    category,
    seats: Number(seats),
    transmission,
    fuelType,
    pricePerDay: Number(pricePerDay),
    currency: (currency || 'INR').trim(),
    depositAmount: Number(depositAmount),
    mileageLimitKmPerDay: Number(mileageLimitKmPerDay ?? 250),
    extraKmFee: Number(extraKmFee ?? 12),
    location: existingLoc._id,
    imageUrl: imageUrl?.trim() || '',
    availableCount: Number(availableCount ?? 1),
    features: Array.isArray(features) ? features.map((f) => String(f).trim()).filter(Boolean) : [],
    isAvailable: Number(availableCount ?? 1) > 0,
  });

  res.status(201).json({ car });
}

export async function removeCar(req: Request, res: Response): Promise<void> {
  const ok = await dataStore.deleteCar(String(req.params.id));
  if (!ok) throw new AppError('Vehicle not found.', 404);
  res.json({ message: 'Vehicle deleted.' });
}

export async function addPolicy(req: Request, res: Response): Promise<void> {
  const { title, category, summary, details } = req.body as {
    title: string;
    category: PolicyCategory;
    summary: string;
    details: string;
  };
  const slug = `${category}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) + '-' + Date.now().toString(36);

  const policy = await dataStore.createPolicy({
    title: title.trim(),
    slug,
    category,
    summary: summary.trim(),
    details: details.trim(),
    effectiveFrom: new Date().toISOString(),
  });
  res.status(201).json({ policy });
}

export async function removePolicy(req: Request, res: Response): Promise<void> {
  const ok = await dataStore.deletePolicy(String(req.params.id));
  if (!ok) throw new AppError('Policy not found.', 404);
  res.json({ message: 'Policy deleted.' });
}

export async function addFAQ(req: Request, res: Response): Promise<void> {
  const { question, answer, category, tags } = req.body as {
    question: string;
    answer: string;
    category: string;
    tags?: string[];
  };
  const faq = await dataStore.createFAQ({
    question: question.trim(),
    answer: answer.trim(),
    category: category.trim(),
    tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    isPublished: true,
  });
  res.status(201).json({ faq });
}

export async function removeFAQ(req: Request, res: Response): Promise<void> {
  const ok = await dataStore.deleteFAQ(String(req.params.id));
  if (!ok) throw new AppError('FAQ not found.', 404);
  res.json({ message: 'FAQ deleted.' });
}

export async function updateTicketStatus(req: Request, res: Response): Promise<void> {
  const { status, priority, adminNotes } = req.body as {
    status?: 'open' | 'escalated_human' | 'in_progress' | 'resolved' | 'closed';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    adminNotes?: string;
  };
  const ticket = await dataStore.updateTicket(String(req.params.id), {
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(adminNotes !== undefined ? { adminNotes } : {}),
  });
  if (!ticket) throw new AppError('Ticket not found.', 404);
  res.json({ ticket });
}
