import mongoose, { Document, Schema } from 'mongoose';

export type PolicyCategory =
  | 'documents'
  | 'age'
  | 'insurance'
  | 'fuel_mileage'
  | 'cancellation'
  | 'late_return'
  | 'payment'
  | 'damage'
  | 'loyalty'
  | 'general';

export interface IPolicy extends Document {
  title: string;
  slug: string;
  category: PolicyCategory;
  summary: string;
  details: string;
  effectiveFrom: Date;
  createdAt: Date;
  updatedAt: Date;
}

const policySchema = new Schema<IPolicy>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: [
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
      ],
      required: true,
      index: true,
    },
    summary: { type: String, required: true, trim: true },
    details: { type: String, required: true, trim: true },
    effectiveFrom: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

policySchema.index({ title: 'text', summary: 'text', details: 'text', category: 'text' });

export const PolicyModel = mongoose.models.Policy || mongoose.model<IPolicy>('Policy', policySchema);
