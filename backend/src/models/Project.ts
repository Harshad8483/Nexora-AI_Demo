import mongoose, { Schema, Document } from 'mongoose';

export interface IProject extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  code: string;
  clientName?: string;
  managerName: string;
  status: 'PLANNING' | 'IN_PROGRESS' | 'AT_RISK' | 'COMPLETED' | 'ON_HOLD';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  progressPct: number;
  budget: number;
  spent: number;
  startDate: Date;
  dueDate: Date;
  assignedEmployeeIds: mongoose.Types.ObjectId[];
}

const ProjectSchema = new Schema<IProject>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true },
    clientName: { type: String, trim: true },
    managerName: { type: String, required: true },
    status: {
      type: String,
      enum: ['PLANNING', 'IN_PROGRESS', 'AT_RISK', 'COMPLETED', 'ON_HOLD'],
      default: 'IN_PROGRESS',
    },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    progressPct: { type: Number, default: 0, min: 0, max: 100 },
    budget: { type: Number, required: true, min: 0 },
    spent: { type: Number, default: 0, min: 0 },
    startDate: { type: Date, required: true },
    dueDate: { type: Date, required: true },
    assignedEmployeeIds: [{ type: Schema.Types.ObjectId, ref: 'Employee' }],
  },
  { timestamps: true }
);

export const Project = mongoose.model<IProject>('Project', ProjectSchema);
