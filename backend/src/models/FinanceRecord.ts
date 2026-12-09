import mongoose, { Schema, Document } from 'mongoose';

export interface IFinanceRecord extends Document {
  organizationId: mongoose.Types.ObjectId;
  type: 'REVENUE' | 'EXPENSE';
  category: string;
  description: string;
  amount: number;
  date: Date;
  status: 'CLEARED' | 'PENDING';
}

const FinanceRecordSchema = new Schema<IFinanceRecord>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    type: { type: String, enum: ['REVENUE', 'EXPENSE'], required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true },
    status: { type: String, enum: ['CLEARED', 'PENDING'], default: 'CLEARED' },
  },
  { timestamps: true }
);

export const FinanceRecord = mongoose.model<IFinanceRecord>('FinanceRecord', FinanceRecordSchema);
