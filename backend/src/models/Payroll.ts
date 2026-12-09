import mongoose, { Schema, Document } from 'mongoose';

export interface IPayroll extends Document {
  organizationId: mongoose.Types.ObjectId;
  employeeId: mongoose.Types.ObjectId;
  employeeName: string;
  month: string;
  baseSalary: number;
  bonus: number;
  deductions: number;
  netPay: number;
  status: 'PROCESSED' | 'PENDING';
}

const PayrollSchema = new Schema<IPayroll>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    employeeName: { type: String, required: true },
    month: { type: String, required: true },
    baseSalary: { type: Number, required: true },
    bonus: { type: Number, default: 0 },
    deductions: { type: Number, default: 0 },
    netPay: { type: Number, required: true },
    status: { type: String, enum: ['PROCESSED', 'PENDING'], default: 'PENDING' },
  },
  { timestamps: true }
);

export const Payroll = mongoose.model<IPayroll>('Payroll', PayrollSchema);
