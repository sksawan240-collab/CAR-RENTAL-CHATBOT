import mongoose, { Document, Schema, Types } from 'mongoose';

export type BookingStatus = 'confirmed' | 'active' | 'completed' | 'cancelled' | 'modified';

export interface IBooking extends Document {
  bookingCode: string;
  user: Types.ObjectId;
  car: Types.ObjectId;
  pickupLocation: Types.ObjectId;
  dropoffLocation: Types.ObjectId;
  pickupDate: Date;
  returnDate: Date;
  totalDays: number;
  totalAmount: number;
  depositPaid: number;
  currency: string;
  insurancePlan: 'Basic' | 'Comprehensive';
  status: BookingStatus;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    bookingCode: { type: String, required: true, unique: true, trim: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    car: { type: Schema.Types.ObjectId, ref: 'Car', required: true },
    pickupLocation: { type: Schema.Types.ObjectId, ref: 'Location', required: true },
    dropoffLocation: { type: Schema.Types.ObjectId, ref: 'Location', required: true },
    pickupDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    totalDays: { type: Number, required: true, min: 1 },
    totalAmount: { type: Number, required: true, min: 0 },
    depositPaid: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    insurancePlan: { type: String, enum: ['Basic', 'Comprehensive'], default: 'Basic' },
    status: {
      type: String,
      enum: ['confirmed', 'active', 'completed', 'cancelled', 'modified'],
      default: 'confirmed',
      index: true,
    },
    notes: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

bookingSchema.index({ bookingCode: 1 }, { unique: true });

export const BookingModel = mongoose.models.Booking || mongoose.model<IBooking>('Booking', bookingSchema);