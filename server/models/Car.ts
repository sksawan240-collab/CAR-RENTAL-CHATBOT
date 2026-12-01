import mongoose, { Document, Schema, Types } from 'mongoose';

export type CarCategory = 'Sedan' | 'SUV' | 'Hatchback' | 'Luxury' | 'Electric' | 'Van';

export interface ICar extends Document {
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
  location: Types.ObjectId;
  imageUrl: string;
  availableCount: number;
  features: string[];
  isAvailable: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const carSchema = new Schema<ICar>(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Sedan', 'SUV', 'Hatchback', 'Luxury', 'Electric', 'Van'],
      required: true,
      index: true,
    },
    seats: { type: Number, required: true, min: 2, max: 12 },
    transmission: { type: String, enum: ['Automatic', 'Manual'], required: true },
    fuelType: { type: String, enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid'], required: true },
    pricePerDay: { type: Number, required: true, min: 0, index: true },
    currency: { type: String, default: 'INR', trim: true },
    depositAmount: { type: Number, required: true, min: 0 },
    mileageLimitKmPerDay: { type: Number, default: 250, min: 0 },
    extraKmFee: { type: Number, default: 12, min: 0 },
    location: { type: Schema.Types.ObjectId, ref: 'Location', required: true, index: true },
    imageUrl: { type: String, default: '' },
    availableCount: { type: Number, default: 1, min: 0 },
    features: [{ type: String, trim: true }],
    isAvailable: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

carSchema.index({ name: 'text', brand: 'text', category: 'text' });

export const CarModel = mongoose.models.Car || mongoose.model<ICar>('Car', carSchema);
