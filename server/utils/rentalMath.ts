import crypto from 'node:crypto';

export interface RentalQuoteInput {
  pricePerDay: number;
  depositAmount: number;
  pickupDate: Date | string;
  returnDate: Date | string;
  insurancePlan?: 'Basic' | 'Comprehensive';
}

export interface RentalQuoteResult {
  totalDays: number;
  baseRentalCost: number;
  insuranceCost: number;
  totalAmount: number;
  depositAmount: number;
}

/**
 * Computes rental duration in full days (minimum 1 day) and cost breakdown.
 */
export function calculateRentalQuote(input: RentalQuoteInput): RentalQuoteResult {
  const start = new Date(input.pickupDate);
  const end = new Date(input.returnDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Invalid pickup or return date');
  }
  if (end.getTime() < start.getTime()) {
    throw new Error('Return date must be on or after pickup date');
  }

  const diffMs = end.getTime() - start.getTime();
  const rawDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const totalDays = Math.max(1, rawDays);

  const baseRentalCost = Math.round(totalDays * Math.max(0, input.pricePerDay));
  const dailyInsurance = input.insurancePlan === 'Comprehensive' ? 350 : 0;
  const insuranceCost = totalDays * dailyInsurance;
  const totalAmount = baseRentalCost + insuranceCost;

  return {
    totalDays,
    baseRentalCost,
    insuranceCost,
    totalAmount,
    depositAmount: Math.max(0, input.depositAmount),
  };
}

/**
 * Generates readable unique reference codes for bookings and tickets.
 */
export function generateReferenceCode(prefix: 'DN-BK' | 'DN-TK'): string {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `${prefix}-${datePart}-${randomPart}`;
}

/**
 * Strips MongoDB query operator keys ($-prefixed or dotted) from untrusted objects.
 */
export function sanitizeNoSqlInput<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeNoSqlInput(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith('$') || k.includes('.')) {
        continue;
      }
      clean[k] = sanitizeNoSqlInput(v);
    }
    return clean as T;
  }
  return value;
}

/**
 * Builds contextual follow-up suggestion chips based on tool activity & user intent.
 */
export function buildSmartSuggestions(context: {
  lastIntent?: string;
  hasCars?: boolean;
  hasBookings?: boolean;
  hasTicket?: boolean;
}): string[] {
  if (context.hasTicket) {
    return [
      'Check my booking status',
      'What documents are required?',
      'Browse available cars',
    ];
  }
  if (context.hasCars) {
    return [
      'What documents do I need to book?',
      'Compare insurance coverage plans',
      'Show pickup locations & hours',
    ];
  }
  if (context.hasBookings) {
    return [
      'How do I extend my rental?',
      'What is the cancellation & refund rule?',
      'Report a vehicle issue',
    ];
  }
  if (context.lastIntent === 'policy') {
    return [
      'See available cars',
      'Check my booking',
      'Talk to a human agent',
    ];
  }
  return [
    'Show available cars',
    'Check my booking',
    'Documents & licence rules',
    'Talk to a human agent',
  ];
}
