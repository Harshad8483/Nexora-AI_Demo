import mongoose, { Schema, Document } from 'mongoose';

export interface IRecruitment extends Document {
  organizationId: mongoose.Types.ObjectId;
  jobTitle: string;
  departmentName: string;
  openings: number;
  applicantsCount: number;
  stage: 'OPEN' | 'INTERVIEWING' | 'OFFER' | 'CLOSED';
  targetHireDate: Date;
}

const RecruitmentSchema = new Schema<IRecruitment>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    jobTitle: { type: String, required: true },
    departmentName: { type: String, required: true },
    openings: { type: Number, default: 1, min: 1 },
    applicantsCount: { type: Number, default: 0, min: 0 },
    stage: {
      type: String,
      enum: ['OPEN', 'INTERVIEWING', 'OFFER', 'CLOSED'],
      default: 'OPEN',
    },
    targetHireDate: { type: Date, required: true },
  },
  { timestamps: true }
);

export const Recruitment = mongoose.model<IRecruitment>('Recruitment', RecruitmentSchema);
