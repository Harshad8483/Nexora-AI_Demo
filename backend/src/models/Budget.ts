import mongoose, { Schema, Document } from 'mongoose';

export interface IBudget extends Document {
  organizationId: mongoose.Types.ObjectId;
  departmentOrCategory: string;
  period: string;
  allocatedAmount: number;
  spentAmount: number;
}

const BudgetSchema = new Schema<IBudget>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    departmentOrCategory: { type: String, required: true },
    period: { type: String, required: true },
    allocatedAmount: { type: Number, required: true, min: 0 },
    spentAmount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const Budget = mongoose.model<IBudget>('Budget', BudgetSchema);
