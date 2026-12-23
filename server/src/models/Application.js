import mongoose from 'mongoose';
import { EMPLOYMENT_TYPES, SOURCES, STATUSES } from '../utils/constants.js';

const applicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, default: 'Full-time' },
    status: { type: String, enum: STATUSES, default: 'Applied' },
    appliedDate: { type: Date, default: Date.now },
    jobUrl: { type: String, trim: true, maxlength: 2048, default: '' },
    jobDescription: { type: String, trim: true, maxlength: 10000, default: '' },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
    source: { type: String, enum: SOURCES, default: 'Manual' },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        ret.userId = ret.userId?.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

applicationSchema.index({ userId: 1, status: 1 });
applicationSchema.index({ userId: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, updatedAt: -1 });

export const Application = mongoose.model('Application', applicationSchema);
