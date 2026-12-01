import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISupportTicket extends Document {
  ticketCode: string;
  user: Types.ObjectId;
  conversation?: Types.ObjectId;
  subject: string;
  description: string;
  category: 'booking' | 'payment' | 'damage' | 'accident' | 'policy' | 'human_handoff' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'escalated_human' | 'in_progress' | 'resolved' | 'closed';
  escalatedToHuman: boolean;
  damageAttachments: { name: string; mimeType: string; dataUrl: string }[];
  adminNotes: string;
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketCode: { type: String, required: true, unique: true, trim: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    subject: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['booking', 'payment', 'damage', 'accident', 'policy', 'human_handoff', 'other'],
      default: 'other',
    },
    priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
    status: {
      type: String,
      enum: ['open', 'escalated_human', 'in_progress', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    escalatedToHuman: { type: Boolean, default: false },
    damageAttachments: [
      {
        name: String,
        mimeType: String,
        dataUrl: String,
      },
    ],
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

supportTicketSchema.index({ ticketCode: 1 }, { unique: true });

export const SupportTicketModel =
  mongoose.models.SupportTicket || mongoose.model<ISupportTicket>('SupportTicket', supportTicketSchema);