import mongoose, { Document, Schema } from 'mongoose';

export interface ILocation extends Document {
  name: string;
  city: string;
  address: string;
  phone: string;
  hours: string;
  pickupInstructions: string;
  isAirport: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const locationSchema = new Schema<ILocation>(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    address: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    hours: { type: String, required: true, trim: true },
    pickupInstructions: { type: String, default: '', trim: true },
    isAirport: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

locationSchema.index({ city: 'text', name: 'text', address: 'text' });

export const LocationModel = mongoose.models.Location || mongoose.model<ILocation>('Location', locationSchema);
