import mongoose, { Schema, Document } from 'mongoose';

export interface ICustomer extends Document {
  organizationId: mongoose.Types.ObjectId;
  companyName: string;
  contactName: string;
  email: string;
  industry: string;
  tier: 'ENTERPRISE' | 'GROWTH' | 'STARTER';
  annualContractValue: number;
  healthScore: number;
  churnRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  satisfactionScore: number;
  lastInteractionDate: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    companyName: { type: String, required: true, trim: true },
    contactName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    industry: { type: String, required: true },
    tier: { type: String, enum: ['ENTERPRISE', 'GROWTH', 'STARTER'], default: 'GROWTH' },
    annualContractValue: { type: Number, required: true, min: 0 },
    healthScore: { type: Number, default: 80, min: 0, max: 100 },
    churnRisk: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'LOW' },
    satisfactionScore: { type: Number, default: 4.3, min: 1, max: 5 },
    lastInteractionDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Customer = mongoose.model<ICustomer>('Customer', CustomerSchema);
