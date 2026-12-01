import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IContextMemory {
  pickupCity?: string;
  pickupDate?: string;
  returnDate?: string;
  budgetPerDay?: number;
  carCategory?: string;
  lastIntent?: string;
  language?: string;
}

export interface IConversation extends Document {
  user: Types.ObjectId;
  title: string;
  contextMemory: IContextMemory;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, default: 'New Support Chat' },
    contextMemory: {
      pickupCity: { type: String, trim: true },
      pickupDate: { type: String, trim: true },
      returnDate: { type: String, trim: true },
      budgetPerDay: { type: Number },
      carCategory: { type: String, trim: true },
      lastIntent: { type: String, trim: true },
      language: { type: String, trim: true },
    },
    lastMessageAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

export const ConversationModel =
  mongoose.models.Conversation || mongoose.model<IConversation>('Conversation', conversationSchema);
