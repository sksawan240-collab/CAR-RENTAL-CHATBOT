import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IFeedback extends Document {
  user: Types.ObjectId;
  conversation: Types.ObjectId;
  message: Types.ObjectId;
  rating: 'up' | 'down';
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    message: { type: Schema.Types.ObjectId, ref: 'Message', required: true, index: true },
    rating: { type: String, enum: ['up', 'down'], required: true },
    comment: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

feedbackSchema.index({ user: 1, message: 1 }, { unique: true });

export const FeedbackModel = mongoose.models.Feedback || mongoose.model<IFeedback>('Feedback', feedbackSchema);
