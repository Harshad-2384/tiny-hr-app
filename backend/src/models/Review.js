import mongoose from 'mongoose';
const { Schema } = mongoose;

export const REVIEW_STATUSES = ['Draft', 'Submitted', 'Under Review', 'Rework Requested', 'Approved'];

const reviewSchema = new Schema(
  {
    reviewId: { type: String, unique: true, index: true }, // RV-2401
    employee: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    cycle: { type: String, default: 'Q3 2026', index: true },
    status: { type: String, enum: REVIEW_STATUSES, default: 'Draft', index: true },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    dueDate: Date,
    selfRating: { type: Number, min: 0, max: 5 },
    managerRating: { type: Number, min: 0, max: 5 },
    comments: String,
  },
  { timestamps: true }
);

export default mongoose.model('Review', reviewSchema);
