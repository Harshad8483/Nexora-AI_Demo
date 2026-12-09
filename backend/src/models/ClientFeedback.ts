import mongoose, { Schema, Document } from 'mongoose';

export interface IClientFeedback extends Document {
  organizationId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  companyName: string;
  projectName?: string;
  rating: number;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  comment: string;
}

const ClientFeedbackSchema = new Schema<IClientFeedback>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    companyName: { type: String, required: true },
    projectName: { type: String },
    rating: { type: Number, required: true, min: 1, max: 5 },
    sentiment: { type: String, enum: ['POSITIVE', 'NEUTRAL', 'NEGATIVE'], default: 'POSITIVE' },
    comment: { type: String, required: true },
  },
  { timestamps: true }
);

export const ClientFeedback = mongoose.model<IClientFeedback>('ClientFeedback', ClientFeedbackSchema);
