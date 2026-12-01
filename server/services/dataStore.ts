import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isUsingMongo } from '../config/db';
import {
  BookingModel,
  CarModel,
  ConversationModel,
  FAQModel,
  FeedbackModel,
  LocationModel,
  MessageModel,
  PolicyModel,
  SupportTicketModel,
  UserModel,
  type BookingStatus,
  type CarCategory,
  type IAttachment,
  type IContextMemory,
  type IRichData,
  type PolicyCategory,
} from '../models';

export interface PlainUser {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: 'customer' | 'admin';
  rememberMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlainLocation {
  _id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  pickupInstructions: string;
  isAirport: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlainCar {
  _id: string;
  name: string;
  brand: string;
  category: CarCategory;
  seats: number;
  transmission: 'Automatic' | 'Manual';
  fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
  pricePerDay: number;
  currency: string;
  depositAmount: number;
  mileageLimitKmPerDay: number;
  extraKmFee: number;
  location: string | PlainLocation;
  imageUrl: string;
  availableCount: number;
  features: string[];
  isAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlainBooking {
  _id: string;
  bookingCode: string;
  user: string | PlainUser;
  car: string | PlainCar;
  pickupLocation: string | PlainLocation;
  dropoffLocation: string | PlainLocation;
  pickupDate: string;
  returnDate: string;
  totalDays: number;
  totalAmount: number;
  depositPaid: number;
  currency: string;
  insurancePlan: 'Basic' | 'Comprehensive';
  status: BookingStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlainPolicy {
  _id: string;
  title: string;
  slug: string;
  category: PolicyCategory;
  summary: string;
  details: string;
  effectiveFrom: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlainFAQ {
  _id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlainConversation {
  _id: string;
  user: string;
  title: string;
  contextMemory: IContextMemory;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlainMessage {
  _id: string;
  conversation: string;
  user: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  attachments: IAttachment[];
  richData?: IRichData;
  deliveryStatus: 'sent' | 'delivered' | 'read';
  isError: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlainTicket {
  _id: string;
  ticketCode: string;
  user: string | PlainUser;
  conversation?: string;
  subject: string;
  description: string;
  category: 'booking' | 'payment' | 'damage' | 'accident' | 'policy' | 'human_handoff' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'escalated_human' | 'in_progress' | 'resolved' | 'closed';
  escalatedToHuman: boolean;
  damageAttachments: { name: string; mimeType: string; dataUrl: string }[];
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlainFeedback {
  _id: string;
  user: string;
  conversation: string;
  message: string;
  rating: 'up' | 'down';
  comment: string;
  createdAt: string;
  updatedAt: string;
}

interface LocalStoreData {
  users: PlainUser[];
  locations: PlainLocation[];
  cars: PlainCar[];
  bookings: PlainBooking[];
  policies: PlainPolicy[];
  faqs: PlainFAQ[];
  conversations: PlainConversation[];
  messages: PlainMessage[];
  tickets: PlainTicket[];
  feedback: PlainFeedback[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'drivenest-store.json');

function emptyStore(): LocalStoreData {
  return {
    users: [],
    locations: [],
    cars: [],
    bookings: [],
    policies: [],
    faqs: [],
    conversations: [],
    messages: [],
    tickets: [],
    feedback: [],
  };
}

function readLocalStore(): LocalStoreData {
  if (!fs.existsSync(STORE_FILE)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const initial = emptyStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const raw = fs.readFileSync(STORE_FILE, 'utf8');
  return { ...emptyStore(), ...JSON.parse(raw) };
}

function writeLocalStore(data: LocalStoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function newId(): string {
  return crypto.randomBytes(12).toString('hex');
}

function toPlain<T>(doc: unknown): T {
  if (!doc) return doc as T;
  return JSON.parse(JSON.stringify(doc)) as T;
}

function matchesSearch(text: string, query: string): boolean {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 1);
  if (words.length === 0) return true;
  const hay = text.toLowerCase();
  return words.some((w) => hay.includes(w));
}

export const dataStore = {
  // ---------------- USERS ----------------
  async findUserByEmail(email: string): Promise<PlainUser | null> {
    const normalized = email.toLowerCase().trim();
    if (isUsingMongo()) {
      const doc = await UserModel.findOne({ email: normalized }).lean();
      return toPlain<PlainUser | null>(doc);
    }
    const store = readLocalStore();
    return store.users.find((u) => u.email === normalized) || null;
  },

  async findUserById(id: string): Promise<PlainUser | null> {
    if (isUsingMongo()) {
      const doc = await UserModel.findById(id).lean();
      return toPlain<PlainUser | null>(doc);
    }
    const store = readLocalStore();
    return store.users.find((u) => u._id === id) || null;
  },

  async countAdmins(): Promise<number> {
    if (isUsingMongo()) {
      return UserModel.countDocuments({ role: 'admin' });
    }
    const store = readLocalStore();
    return store.users.filter((u) => u.role === 'admin').length;
  },

  async createUser(input: {
    fullName: string;
    email: string;
    phone: string;
    passwordHash: string;
    role?: 'customer' | 'admin';
  }): Promise<PlainUser> {
    const normalizedEmail = input.email.toLowerCase().trim();
    if (isUsingMongo()) {
      const doc = await UserModel.create({
        fullName: input.fullName,
        email: normalizedEmail,
        phone: input.phone,
        passwordHash: input.passwordHash,
        role: input.role || 'customer',
      });
      return toPlain<PlainUser>(doc);
    }
    const store = readLocalStore();
    if (store.users.some((u) => u.email === normalizedEmail)) {
      throw new Error('Email already registered');
    }
    const now = new Date().toISOString();
    const user: PlainUser = {
      _id: newId(),
      fullName: input.fullName,
      email: normalizedEmail,
      phone: input.phone,
      passwordHash: input.passwordHash,
      role: input.role || 'customer',
      rememberMe: false,
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(user);
    writeLocalStore(store);
    return user;
  },

  async updateUser(id: string, patch: Partial<Pick<PlainUser, 'role' | 'rememberMe' | 'fullName' | 'phone'>>): Promise<PlainUser | null> {
    if (isUsingMongo()) {
      const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return toPlain<PlainUser | null>(doc);
    }
    const store = readLocalStore();
    const idx = store.users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    store.users[idx] = { ...store.users[idx], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.users[idx];
  },

  // ---------------- LOCATIONS ----------------
  async listLocations(city?: string): Promise<PlainLocation[]> {
    if (isUsingMongo()) {
      const filter: Record<string, unknown> = { isActive: true };
      if (city) {
        filter.city = { $regex: city, $options: 'i' };
      }
      const docs = await LocationModel.find(filter).sort({ city: 1, name: 1 }).lean();
      return toPlain<PlainLocation[]>(docs);
    }
    const store = readLocalStore();
    return store.locations
      .filter((loc) => loc.isActive && (!city || loc.city.toLowerCase().includes(city.toLowerCase())))
      .sort((a, b) => a.city.localeCompare(b.city));
  },

  async createLocation(input: Omit<PlainLocation, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainLocation> {
    if (isUsingMongo()) {
      const doc = await LocationModel.create(input);
      return toPlain<PlainLocation>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const loc: PlainLocation = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.locations.push(loc);
    writeLocalStore(store);
    return loc;
  },

  async deleteLocation(id: string): Promise<boolean> {
    if (isUsingMongo()) {
      const res = await LocationModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const prev = store.locations.length;
    store.locations = store.locations.filter((l) => l._id !== id);
    writeLocalStore(store);
    return store.locations.length < prev;
  },

  // ---------------- CARS ----------------
  async searchCars(filters: {
    category?: string;
    city?: string;
    maxPricePerDay?: number;
    seats?: number;
    fuelType?: string;
    includeUnavailable?: boolean;
  }): Promise<PlainCar[]> {
    if (isUsingMongo()) {
      const query: Record<string, unknown> = {};
      if (!filters.includeUnavailable) {
        query.isAvailable = true;
        query.availableCount = { $gt: 0 };
      }
      if (filters.category) query.category = new RegExp(`^${filters.category}$`, 'i');
      if (filters.fuelType) query.fuelType = new RegExp(`^${filters.fuelType}$`, 'i');
      if (typeof filters.maxPricePerDay === 'number') query.pricePerDay = { $lte: filters.maxPricePerDay };
      if (typeof filters.seats === 'number') query.seats = { $gte: filters.seats };

      let docs = await CarModel.find(query).populate('location').sort({ pricePerDay: 1 }).lean();
      let plain = toPlain<PlainCar[]>(docs);
      if (filters.city) {
        const needle = filters.city.toLowerCase();
        plain = plain.filter((c) => {
          const loc = c.location as PlainLocation | undefined;
          return loc && typeof loc === 'object' && loc.city.toLowerCase().includes(needle);
        });
      }
      return plain;
    }

    const store = readLocalStore();
    return store.cars
      .map((car) => ({
        ...car,
        location: store.locations.find((l) => l._id === car.location) || car.location,
      }))
      .filter((car) => {
        if (!filters.includeUnavailable && (!car.isAvailable || car.availableCount <= 0)) return false;
        if (filters.category && car.category.toLowerCase() !== filters.category.toLowerCase()) return false;
        if (filters.fuelType && car.fuelType.toLowerCase() !== filters.fuelType.toLowerCase()) return false;
        if (typeof filters.maxPricePerDay === 'number' && car.pricePerDay > filters.maxPricePerDay) return false;
        if (typeof filters.seats === 'number' && car.seats < filters.seats) return false;
        if (filters.city) {
          const loc = car.location as PlainLocation | string;
          if (typeof loc === 'string' || !loc.city.toLowerCase().includes(filters.city.toLowerCase())) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => a.pricePerDay - b.pricePerDay);
  },

  async findCarById(id: string): Promise<PlainCar | null> {
    if (isUsingMongo()) {
      const doc = await CarModel.findById(id).populate('location').lean();
      return toPlain<PlainCar | null>(doc);
    }
    const store = readLocalStore();
    const car = store.cars.find((c) => c._id === id);
    if (!car) return null;
    return {
      ...car,
      location: store.locations.find((l) => l._id === car.location) || car.location,
    };
  },

  async createCar(input: Omit<PlainCar, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainCar> {
    if (isUsingMongo()) {
      const doc = await CarModel.create(input);
      const populated = await CarModel.findById(doc._id).populate('location').lean();
      return toPlain<PlainCar>(populated);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const car: PlainCar = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.cars.push(car);
    writeLocalStore(store);
    return {
      ...car,
      location: store.locations.find((l) => l._id === car.location) || car.location,
    };
  },

  async deleteCar(id: string): Promise<boolean> {
    if (isUsingMongo()) {
      const res = await CarModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const prev = store.cars.length;
    store.cars = store.cars.filter((c) => c._id !== id);
    writeLocalStore(store);
    return store.cars.length < prev;
  },

  // ---------------- BOOKINGS ----------------
  async listUserBookings(userId: string, filters?: { bookingCode?: string; status?: string }): Promise<PlainBooking[]> {
    if (isUsingMongo()) {
      const query: Record<string, unknown> = { user: userId };
      if (filters?.bookingCode) query.bookingCode = filters.bookingCode.trim().toUpperCase();
      if (filters?.status) query.status = filters.status;
      const docs = await BookingModel.find(query)
        .populate('car')
        .populate('pickupLocation')
        .populate('dropoffLocation')
        .sort({ createdAt: -1 })
        .lean();
      return toPlain<PlainBooking[]>(docs);
    }
    const store = readLocalStore();
    return store.bookings
      .filter((b) => {
        if (b.user !== userId) return false;
        if (filters?.bookingCode && b.bookingCode.toUpperCase() !== filters.bookingCode.trim().toUpperCase()) return false;
        if (filters?.status && b.status !== filters.status) return false;
        return true;
      })
      .map((b) => ({
        ...b,
        car: store.cars.find((c) => c._id === b.car) || b.car,
        pickupLocation: store.locations.find((l) => l._id === b.pickupLocation) || b.pickupLocation,
        dropoffLocation: store.locations.find((l) => l._id === b.dropoffLocation) || b.dropoffLocation,
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createBooking(input: Omit<PlainBooking, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainBooking> {
    if (isUsingMongo()) {
      const doc = await BookingModel.create(input);
      const populated = await BookingModel.findById(doc._id)
        .populate('car')
        .populate('pickupLocation')
        .populate('dropoffLocation')
        .lean();
      return toPlain<PlainBooking>(populated);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const booking: PlainBooking = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.bookings.push(booking);
    writeLocalStore(store);
    return {
      ...booking,
      car: store.cars.find((c) => c._id === booking.car) || booking.car,
      pickupLocation: store.locations.find((l) => l._id === booking.pickupLocation) || booking.pickupLocation,
      dropoffLocation: store.locations.find((l) => l._id === booking.dropoffLocation) || booking.dropoffLocation,
    };
  },

  async updateUserBooking(
    userId: string,
    bookingCode: string,
    patch: Partial<Pick<PlainBooking, 'status' | 'returnDate' | 'totalDays' | 'totalAmount' | 'notes'>>
  ): Promise<PlainBooking | null> {
    const code = bookingCode.trim().toUpperCase();
    if (isUsingMongo()) {
      const doc = await BookingModel.findOneAndUpdate(
        { user: userId, bookingCode: code },
        { $set: patch },
        { new: true }
      )
        .populate('car')
        .populate('pickupLocation')
        .populate('dropoffLocation')
        .lean();
      return toPlain<PlainBooking | null>(doc);
    }
    const store = readLocalStore();
    const idx = store.bookings.findIndex((b) => b.user === userId && b.bookingCode.toUpperCase() === code);
    if (idx === -1) return null;
    store.bookings[idx] = { ...store.bookings[idx], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    const updated = store.bookings[idx];
    return {
      ...updated,
      car: store.cars.find((c) => c._id === updated.car) || updated.car,
      pickupLocation: store.locations.find((l) => l._id === updated.pickupLocation) || updated.pickupLocation,
      dropoffLocation: store.locations.find((l) => l._id === updated.dropoffLocation) || updated.dropoffLocation,
    };
  },

  // ---------------- POLICIES & FAQS ----------------
  async searchPolicies(filters: { query?: string; category?: string }): Promise<PlainPolicy[]> {
    if (isUsingMongo()) {
      const q: Record<string, unknown> = {};
      if (filters.category) q.category = filters.category;
      const docs = await PolicyModel.find(q).sort({ category: 1, title: 1 }).lean();
      let plain = toPlain<PlainPolicy[]>(docs);
      if (filters.query) {
        plain = plain.filter((p) => matchesSearch(`${p.title} ${p.summary} ${p.details} ${p.category}`, filters.query!));
      }
      return plain;
    }
    const store = readLocalStore();
    return store.policies.filter((p) => {
      if (filters.category && p.category !== filters.category) return false;
      if (filters.query && !matchesSearch(`${p.title} ${p.summary} ${p.details} ${p.category}`, filters.query)) {
        return false;
      }
      return true;
    });
  },

  async createPolicy(input: Omit<PlainPolicy, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainPolicy> {
    if (isUsingMongo()) {
      const doc = await PolicyModel.create(input);
      return toPlain<PlainPolicy>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const policy: PlainPolicy = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.policies.push(policy);
    writeLocalStore(store);
    return policy;
  },

  async deletePolicy(id: string): Promise<boolean> {
    if (isUsingMongo()) {
      const res = await PolicyModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const prev = store.policies.length;
    store.policies = store.policies.filter((p) => p._id !== id);
    writeLocalStore(store);
    return store.policies.length < prev;
  },

  async searchFAQs(filters: { query?: string; category?: string }): Promise<PlainFAQ[]> {
    if (isUsingMongo()) {
      const q: Record<string, unknown> = { isPublished: true };
      if (filters.category) q.category = new RegExp(filters.category, 'i');
      const docs = await FAQModel.find(q).sort({ category: 1 }).lean();
      let plain = toPlain<PlainFAQ[]>(docs);
      if (filters.query) {
        plain = plain.filter((f) =>
          matchesSearch(`${f.question} ${f.answer} ${f.category} ${f.tags.join(' ')}`, filters.query!)
        );
      }
      return plain;
    }
    const store = readLocalStore();
    return store.faqs.filter((f) => {
      if (!f.isPublished) return false;
      if (filters.category && !f.category.toLowerCase().includes(filters.category.toLowerCase())) return false;
      if (filters.query && !matchesSearch(`${f.question} ${f.answer} ${f.category} ${f.tags.join(' ')}`, filters.query)) {
        return false;
      }
      return true;
    });
  },

  async createFAQ(input: Omit<PlainFAQ, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainFAQ> {
    if (isUsingMongo()) {
      const doc = await FAQModel.create(input);
      return toPlain<PlainFAQ>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const faq: PlainFAQ = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.faqs.push(faq);
    writeLocalStore(store);
    return faq;
  },

  async deleteFAQ(id: string): Promise<boolean> {
    if (isUsingMongo()) {
      const res = await FAQModel.findByIdAndDelete(id);
      return Boolean(res);
    }
    const store = readLocalStore();
    const prev = store.faqs.length;
    store.faqs = store.faqs.filter((f) => f._id !== id);
    writeLocalStore(store);
    return store.faqs.length < prev;
  },

  // ---------------- CONVERSATIONS & MESSAGES ----------------
  async listConversations(userId: string, search?: string): Promise<PlainConversation[]> {
    if (isUsingMongo()) {
      const query: Record<string, unknown> = { user: userId };
      if (search) query.title = { $regex: search, $options: 'i' };
      const docs = await ConversationModel.find(query).sort({ lastMessageAt: -1 }).lean();
      return toPlain<PlainConversation[]>(docs);
    }
    const store = readLocalStore();
    return store.conversations
      .filter((c) => c.user === userId && (!search || c.title.toLowerCase().includes(search.toLowerCase())))
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
  },

  async findConversation(id: string, userId: string): Promise<PlainConversation | null> {
    if (isUsingMongo()) {
      const doc = await ConversationModel.findOne({ _id: id, user: userId }).lean();
      return toPlain<PlainConversation | null>(doc);
    }
    const store = readLocalStore();
    return store.conversations.find((c) => c._id === id && c.user === userId) || null;
  },

  async createConversation(userId: string, title = 'New Support Chat'): Promise<PlainConversation> {
    if (isUsingMongo()) {
      const doc = await ConversationModel.create({ user: userId, title, contextMemory: {}, lastMessageAt: new Date() });
      return toPlain<PlainConversation>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const conv: PlainConversation = {
      _id: newId(),
      user: userId,
      title,
      contextMemory: {},
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now,
    };
    store.conversations.push(conv);
    writeLocalStore(store);
    return conv;
  },

  async updateConversation(
    id: string,
    userId: string,
    patch: { title?: string; contextMemory?: Partial<IContextMemory>; lastMessageAt?: Date | string }
  ): Promise<PlainConversation | null> {
    if (isUsingMongo()) {
      const existing = await ConversationModel.findOne({ _id: id, user: userId });
      if (!existing) return null;
      if (patch.title !== undefined) existing.title = patch.title;
      if (patch.contextMemory) {
        existing.contextMemory = { ...existing.contextMemory, ...patch.contextMemory };
      }
      if (patch.lastMessageAt) existing.lastMessageAt = new Date(patch.lastMessageAt);
      await existing.save();
      return toPlain<PlainConversation>(existing);
    }
    const store = readLocalStore();
    const idx = store.conversations.findIndex((c) => c._id === id && c.user === userId);
    if (idx === -1) return null;
    const prev = store.conversations[idx];
    store.conversations[idx] = {
      ...prev,
      title: patch.title !== undefined ? patch.title : prev.title,
      contextMemory: patch.contextMemory ? { ...prev.contextMemory, ...patch.contextMemory } : prev.contextMemory,
      lastMessageAt: patch.lastMessageAt ? new Date(patch.lastMessageAt).toISOString() : prev.lastMessageAt,
      updatedAt: new Date().toISOString(),
    };
    writeLocalStore(store);
    return store.conversations[idx];
  },

  async deleteConversation(id: string, userId: string): Promise<boolean> {
    if (isUsingMongo()) {
      const res = await ConversationModel.findOneAndDelete({ _id: id, user: userId });
      if (!res) return false;
      await MessageModel.deleteMany({ conversation: id, user: userId });
      return true;
    }
    const store = readLocalStore();
    const prev = store.conversations.length;
    store.conversations = store.conversations.filter((c) => !(c._id === id && c.user === userId));
    if (store.conversations.length === prev) return false;
    store.messages = store.messages.filter((m) => !(m.conversation === id && m.user === userId));
    writeLocalStore(store);
    return true;
  },

  async clearConversationMessages(conversationId: string, userId: string): Promise<boolean> {
    if (isUsingMongo()) {
      const conv = await ConversationModel.findOne({ _id: conversationId, user: userId });
      if (!conv) return false;
      await MessageModel.deleteMany({ conversation: conversationId, user: userId });
      conv.contextMemory = {};
      await conv.save();
      return true;
    }
    const store = readLocalStore();
    const conv = store.conversations.find((c) => c._id === conversationId && c.user === userId);
    if (!conv) return false;
    store.messages = store.messages.filter((m) => !(m.conversation === conversationId && m.user === userId));
    conv.contextMemory = {};
    writeLocalStore(store);
    return true;
  },

  async listMessages(conversationId: string, userId: string): Promise<PlainMessage[]> {
    if (isUsingMongo()) {
      const docs = await MessageModel.find({ conversation: conversationId, user: userId })
        .sort({ createdAt: 1 })
        .lean();
      return toPlain<PlainMessage[]>(docs);
    }
    const store = readLocalStore();
    return store.messages
      .filter((m) => m.conversation === conversationId && m.user === userId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async createMessage(input: Omit<PlainMessage, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainMessage> {
    if (isUsingMongo()) {
      const doc = await MessageModel.create(input);
      await ConversationModel.findByIdAndUpdate(input.conversation, { $set: { lastMessageAt: new Date() } });
      return toPlain<PlainMessage>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const msg: PlainMessage = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.messages.push(msg);
    const conv = store.conversations.find((c) => c._id === input.conversation);
    if (conv) {
      conv.lastMessageAt = now;
      conv.updatedAt = now;
    }
    writeLocalStore(store);
    return msg;
  },

  async deleteMessage(messageId: string, userId: string): Promise<boolean> {
    if (isUsingMongo()) {
      const res = await MessageModel.findOneAndDelete({ _id: messageId, user: userId });
      return Boolean(res);
    }
    const store = readLocalStore();
    const prev = store.messages.length;
    store.messages = store.messages.filter((m) => !(m._id === messageId && m.user === userId));
    writeLocalStore(store);
    return store.messages.length < prev;
  },

  // ---------------- TICKETS ----------------
  async listTickets(filters?: { userId?: string; status?: string }): Promise<PlainTicket[]> {
    if (isUsingMongo()) {
      const q: Record<string, unknown> = {};
      if (filters?.userId) q.user = filters.userId;
      if (filters?.status) q.status = filters.status;
      const docs = await SupportTicketModel.find(q).populate('user', 'fullName email phone').sort({ createdAt: -1 }).lean();
      return toPlain<PlainTicket[]>(docs);
    }
    const store = readLocalStore();
    return store.tickets
      .filter((t) => {
        if (filters?.userId && t.user !== filters.userId) return false;
        if (filters?.status && t.status !== filters.status) return false;
        return true;
      })
      .map((t) => {
        const u = store.users.find((usr) => usr._id === t.user);
        return {
          ...t,
          user: u ? ({ ...u, passwordHash: '' } as PlainUser) : t.user,
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async createTicket(input: Omit<PlainTicket, '_id' | 'createdAt' | 'updatedAt'>): Promise<PlainTicket> {
    if (isUsingMongo()) {
      const doc = await SupportTicketModel.create(input);
      return toPlain<PlainTicket>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const ticket: PlainTicket = { ...input, _id: newId(), createdAt: now, updatedAt: now };
    store.tickets.push(ticket);
    writeLocalStore(store);
    return ticket;
  },

  async updateTicket(
    id: string,
    patch: Partial<Pick<PlainTicket, 'status' | 'priority' | 'adminNotes'>>
  ): Promise<PlainTicket | null> {
    if (isUsingMongo()) {
      const doc = await SupportTicketModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean();
      return toPlain<PlainTicket | null>(doc);
    }
    const store = readLocalStore();
    const idx = store.tickets.findIndex((t) => t._id === id);
    if (idx === -1) return null;
    store.tickets[idx] = { ...store.tickets[idx], ...patch, updatedAt: new Date().toISOString() };
    writeLocalStore(store);
    return store.tickets[idx];
  },

  // ---------------- FEEDBACK ----------------
  async upsertFeedback(input: {
    user: string;
    conversation: string;
    message: string;
    rating: 'up' | 'down';
    comment?: string;
  }): Promise<PlainFeedback> {
    if (isUsingMongo()) {
      const doc = await FeedbackModel.findOneAndUpdate(
        { user: input.user, message: input.message },
        { $set: { conversation: input.conversation, rating: input.rating, comment: input.comment || '' } },
        { upsert: true, new: true }
      ).lean();
      return toPlain<PlainFeedback>(doc);
    }
    const store = readLocalStore();
    const now = new Date().toISOString();
    const idx = store.feedback.findIndex((f) => f.user === input.user && f.message === input.message);
    if (idx !== -1) {
      store.feedback[idx] = {
        ...store.feedback[idx],
        rating: input.rating,
        comment: input.comment || '',
        updatedAt: now,
      };
      writeLocalStore(store);
      return store.feedback[idx];
    }
    const fb: PlainFeedback = {
      _id: newId(),
      user: input.user,
      conversation: input.conversation,
      message: input.message,
      rating: input.rating,
      comment: input.comment || '',
      createdAt: now,
      updatedAt: now,
    };
    store.feedback.push(fb);
    writeLocalStore(store);
    return fb;
  },

  async listConversationFeedback(conversationId: string, userId: string): Promise<PlainFeedback[]> {
    if (isUsingMongo()) {
      const docs = await FeedbackModel.find({ conversation: conversationId, user: userId }).lean();
      return toPlain<PlainFeedback[]>(docs);
    }
    const store = readLocalStore();
    return store.feedback.filter((f) => f.conversation === conversationId && f.user === userId);
  },
};
