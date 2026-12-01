import mongoose, { Document, Schema } from 'mongoose';

export interface IFAQ extends Document {
  question: string;
  answer: string;
  category: string;
  tags: string[];
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<IFAQ>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, index: true },
    tags: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

faqSchema.index({ question: 'text', answer: 'text', category: 'text', tags: 'text' });

export const FAQModel = mongoose.models.FAQ || mongoose.model<IFAQ>('FAQ', faqSchema);
