import mongoose from 'mongoose';
import { EVENT_TYPES, STATUSES } from '../utils/constants.js';

const eventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Application', required: true },
    eventType: { type: String, enum: EVENT_TYPES, required: true },
    previousStatus: { type: String, enum: STATUSES },
    newStatus: { type: String, enum: STATUSES },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    eventDate: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        ret.userId = ret.userId?.toString();
        ret.applicationId = ret.applicationId?.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

eventSchema.index({ applicationId: 1, eventDate: -1 });
eventSchema.index({ userId: 1, eventDate: -1 });

export const ApplicationEvent = mongoose.model('ApplicationEvent', eventSchema);
