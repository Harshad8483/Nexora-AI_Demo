import mongoose, { Schema, Document } from 'mongoose';

export interface IOrganization extends Document {
  name: string;
  industrySector: string;
  currency: string;
  fiscalYearStart: string;
  settings: {
    aiInsightsEnabled: boolean;
    autoRiskAlerts: boolean;
    budgetAlertThresholdPct: number;
    overloadThresholdPct: number;
  };
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true },
    industrySector: { type: String, required: true, trim: true },
    currency: { type: String, default: 'USD' },
    fiscalYearStart: { type: String, default: 'January' },
    settings: {
      aiInsightsEnabled: { type: Boolean, default: true },
      autoRiskAlerts: { type: Boolean, default: true },
      budgetAlertThresholdPct: { type: Number, default: 85 },
      overloadThresholdPct: { type: Number, default: 90 },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const Organization = mongoose.model<IOrganization>('Organization', OrganizationSchema);
