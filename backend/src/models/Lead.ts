import mongoose, { Schema, Document } from 'mongoose';

export interface ILead extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  company: string;
  email: string;
  source: 'INBOUND' | 'OUTBOUND' | 'REFERRAL' | 'PARTNER';
  stage: 'NEW' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
  estimatedValue: number;
  probabilityPct: number;
  assignedTo: string;
}

const LeadSchema = new Schema<ILead>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true },
    company: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    source: {
      type: String,
      enum: ['INBOUND', 'OUTBOUND', 'REFERRAL', 'PARTNER'],
      default: 'INBOUND',
    },
    stage: {
      type: String,
      enum: ['NEW', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'],
      default: 'NEW',
    },
    estimatedValue: { type: Number, required: true, min: 0 },
    probabilityPct: { type: Number, default: 25, min: 0, max: 100 },
    assignedTo: { type: String, default: 'Sales Team' },
  },
  { timestamps: true }
);

export const Lead = mongoose.model<ILead>('Lead', LeadSchema);
