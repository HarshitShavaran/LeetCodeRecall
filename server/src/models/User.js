import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    googleId: {
      type: String,
      default: null,
      index: true,
    },
    leetcodeUsername: {
      type: String,
      trim: true,
      default: null,
    },
    dailyReviewCap: {
      type: Number,
      default: 5,
      min: 1,
      max: 50,
    },
    autopilotEnabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    digestTime: {
      type: String,
      default: '08:00',
    },
    lastDigestSentDate: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);
