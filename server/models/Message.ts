import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAttachment {
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

export interface IRichData {
  type?: 'cars' | 'bookings' | 'ticket' | 'policies' | 'locations';
  cars?: Record<string, unknown>[];
  bookings?: Record<string, unknown>[];
  ticket?: Record<string, unknown>;
  policies?: Record<string, unknown>[];
  locations?: Record<string, unknown>[];
  suggestions?: string[];
}

export interface IMessage extends Document {
  conversation: Types.ObjectId;
  user: Types.ObjectId;
  sender: 'user' | 'assistant' | 'system';
  content: string;
  attachments: IAttachment[];
  richData?: IRichData;
  deliveryStatus: 'sent' | 'delivered' | 'read';
  isError: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    sender: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    attachments: [
      {
        name: String,
        mimeType: String,
        size: Number,
        dataUrl: String,
      },
    ],
    richData: { type: Schema.Types.Mixed },
    deliveryStatus: { type: String, enum: ['sent', 'delivered', 'read'], default: 'delivered' },
    isError: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const MessageModel = mongoose.models.Message || mongoose.model<IMessage>('Message', messageSchema);
