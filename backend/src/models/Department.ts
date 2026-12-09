import mongoose, { Schema, Document } from 'mongoose';

export interface IDepartment extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  code: string;
  headName: string;
  budgetAllocated: number;
  headcountTarget: number;
}

const DepartmentSchema = new Schema<IDepartment>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true },
    headName: { type: String, required: true },
    budgetAllocated: { type: Number, default: 0 },
    headcountTarget: { type: Number, default: 10 },
  },
  { timestamps: true }
);

export const Department = mongoose.model<IDepartment>('Department', DepartmentSchema);
