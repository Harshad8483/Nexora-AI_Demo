import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  organizationId: mongoose.Types.ObjectId;
  targetRoles: string[];
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  domain: 'OVERVIEW' | 'HRMS' | 'PROJECTS' | 'FINANCE' | 'CRM' | 'ADMIN';
  readBy: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    targetRoles: [{ type: String, required: true }],
    title: { type: String, required: true },
    message: { type: String, required: true },
    severity: { type: String, enum: ['info', 'warning', 'critical', 'success'], default: 'info' },
    domain: {
      type: String,
      enum: ['OVERVIEW', 'HRMS', 'PROJECTS', 'FINANCE', 'CRM', 'ADMIN'],
      default: 'OVERVIEW',
    },
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
