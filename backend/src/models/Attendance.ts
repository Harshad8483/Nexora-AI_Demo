import mongoose, { Schema, Document } from 'mongoose';

export interface IAttendance extends Document {
  organizationId: mongoose.Types.ObjectId;
  employeeId: mongoose.Types.ObjectId;
  employeeName: string;
  date: string;
  status: 'PRESENT' | 'LATE' | 'ABSENT' | 'REMOTE';
  hoursWorked: number;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    employeeName: { type: String, required: true },
    date: { type: String, required: true },
    status: { type: String, enum: ['PRESENT', 'LATE', 'ABSENT', 'REMOTE'], default: 'PRESENT' },
    hoursWorked: { type: Number, default: 8, min: 0, max: 24 },
  },
  { timestamps: true }
);

export const Attendance = mongoose.model<IAttendance>('Attendance', AttendanceSchema);
