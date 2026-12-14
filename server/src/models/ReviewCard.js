import mongoose from 'mongoose';

const reviewHistorySchema = new mongoose.Schema(
  {
    reviewedAt: { type: Date, default: Date.now },
    quality: { type: Number, min: 0, max: 5, required: true },
    timeTakenSec: { type: Number, default: 0 },
    autoGraded: { type: Boolean, default: false },
  },
  { _id: false }
);

const reviewCardSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    easeFactor: {
      type: Number,
      default: 2.5,
      min: 1.3,
    },
    intervalDays: {
      type: Number,
      default: 1,
      min: 1,
    },
    repetitions: {
      type: Number,
      default: 0,
      min: 0,
    },
    nextReviewDate: {
      type: Date,
      required: true,
    },
    activeTimerStartedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
    },
    history: {
      type: [reviewHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

reviewCardSchema.index({ userId: 1, problemId: 1 }, { unique: true });
reviewCardSchema.index({ userId: 1, nextReviewDate: 1 });

export const ReviewCard = mongoose.model('ReviewCard', reviewCardSchema);
