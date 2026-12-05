import mongoose from 'mongoose';
const { Schema } = mongoose;

// Small helper model (6th) that powers the dashboard header + "Performance trend" chart
const cycleSchema = new Schema(
  {
    name: { type: String, required: true, unique: true }, // "Q3 2026"
    ownerName: { type: String, default: 'HR Admin' },
    startDate: Date,
    endDate: Date,
    targetRating: { type: Number, default: 4 },
    isActive: { type: Boolean, default: false },
    trend: [{ month: String, avgRating: Number, _id: false }],
  },
  { timestamps: true }
);

export default mongoose.model('Cycle', cycleSchema);
