import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    displayName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },

    originalName: {
      type: String,
      required: true,
      maxlength: 255,
    },

    format: {
      type: String,
      enum: ['pdf', 'docx'],
      required: true,
    },

    mimeType: {
      type: String,
      required: true,
    },

    bytes: {
      type: Number,
      required: true,
      min: 1,
    },

    cloudinaryPublicId: {
      type: String,
      required: true,
      unique: true,
    },

    resourceType: {
      type: String,
      enum: ['raw'],
      default: 'raw',
      required: true,
    },

    deliveryType: {
      type: String,
      enum: ['authenticated'],
      default: 'authenticated',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        ret.userId = ret.userId?.toString();
        delete ret._id;
        delete ret.cloudinaryPublicId;
        return ret;
      },
    },
  },
);

resumeSchema.index({ userId: 1, createdAt: -1 });

export const Resume = mongoose.model('Resume', resumeSchema);