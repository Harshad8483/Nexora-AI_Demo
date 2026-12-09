import mongoose, { Schema, Document } from 'mongoose';

export interface IEmployee extends Document {
  organizationId: mongoose.Types.ObjectId;
  employeeCode: string;
  fullName: string;
  email: string;
  departmentId?: mongoose.Types.ObjectId;
  departmentName: string;
  designation: string;
  employmentType: 'FULL_TIME' | 'CONTRACT' | 'PART_TIME';
  status: 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  baseSalary: number;
  workloadPct: number;
  joinDate: Date;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    employeeCode: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
    departmentName: { type: String, required: true },
    designation: { type: String, required: true },
    employmentType: {
      type: String,
      enum: ['FULL_TIME', 'CONTRACT', 'PART_TIME'],
      default: 'FULL_TIME',
    },
    status: { type: String, enum: ['ACTIVE', 'ON_LEAVE', 'TERMINATED'], default: 'ACTIVE' },
    baseSalary: { type: Number, required: true, min: 0 },
    workloadPct: { type: Number, default: 75, min: 0, max: 150 },
    joinDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Employee = mongoose.model<IEmployee>('Employee', EmployeeSchema);
