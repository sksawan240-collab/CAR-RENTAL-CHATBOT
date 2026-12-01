export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt?: string;
}

export interface LocationItem {
  _id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  pickupInstructions: string;
  isAirport: boolean;
  isActive: boolean;
}

export interface CarItem {
  _id: string;
  name: string;
  brand: string;
  category: 'Sedan' | 'SUV' | 'Hatchback' | 'Luxury' | 'Electric' | 'Van';
  seats: number;
  transmission: 'Automatic' | 'Manual';
  fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid';
  pricePerDay: number;
  currency: string;
  depositAmount: number;
  mileageLimitKmPerDay: number;
  extraKmFee: number;
  location: LocationItem | string;
  imageUrl?: string;
  availableCount: number;
  features: string[];
  isAvailable: boolean;
}

export interface BookingItem {
  _id: string;
  bookingCode: string;
  car: CarItem | string;
  pickupLocation: LocationItem | string;
  dropoffLocation: LocationItem | string;
  pickupDate: string;
  returnDate: string;
  totalDays: number;
  totalAmount: number;
  depositPaid: number;
  currency: string;
  insurancePlan: 'Basic' | 'Comprehensive';
  status: 'confirmed' | 'active' | 'completed' | 'cancelled' | 'modified';
  notes: string;
  createdAt: string;
}

export interface PolicyItem {
  _id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  details: string;
  effectiveFrom: string;
}

export interface FAQItem {
  _id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
  isPublished: boolean;
}

export interface SupportTicketItem {
  _id: string;
  ticketCode: string;
  user?: User | string;
  subject: string;
  description: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'escalated_human' | 'in_progress' | 'resolved' | 'closed';
  escalatedToHuman: boolean;
  adminNotes: string;
  createdAt: string;
}

export interface AttachmentItem {
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

export interface RichData {
  type?: 'cars' | 'bookings' | 'ticket' | 'policies' | 'locations';
  cars?: CarItem[];
  bookings?: BookingItem[];
  ticket?: SupportTicketItem;
  policies?: PolicyItem[];
  locations?: LocationItem[];
  suggestions?: string[];
}

export interface ConversationItem {
  _id: string;
  title: string;
  contextMemory?: {
    pickupCity?: string;
    pickupDate?: string;
    returnDate?: string;
    budgetPerDay?: number;
    carCategory?: string;
    language?: string;
  };
  lastMessageAt: string;
  createdAt: string;
}

export interface MessageItem {
  _id: string;
  conversation: string;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  attachments?: AttachmentItem[];
  richData?: RichData;
  deliveryStatus: 'sent' | 'delivered' | 'read';
  isError?: boolean;
  createdAt: string;
}

export interface FeedbackItem {
  _id: string;
  message: string;
  rating: 'up' | 'down';
}
