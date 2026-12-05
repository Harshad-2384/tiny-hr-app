import mongoose from 'mongoose';
const { Schema } = mongoose;

const assignmentSchema = new Schema({
  employee: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  proficiency: { type: Number, min: 0, max: 5, default: 0 }, // 5-star rating
  assignedAt: { type: Date, default: Date.now },
});

const courseSchema = new Schema(
  {
    code: { type: String, unique: true, index: true }, // TR-101
    title: { type: String, required: [true, 'Title is required'], trim: true },
    category: { type: String, enum: ['Safety', 'Quality', 'Production', 'Process'], default: 'Safety' },
    durationHours: { type: Number, default: 4, min: 0 },
    status: { type: String, enum: ['Active', 'Draft'], default: 'Active' },
    description: { type: String, default: '' },
    assignments: [assignmentSchema],
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

courseSchema.virtual('assignedCount').get(function () { return this.assignments.length; });
courseSchema.virtual('completion').get(function () {
  if (!this.assignments.length) return 0;
  return Math.round(this.assignments.reduce((t, a) => t + a.progress, 0) / this.assignments.length);
});
courseSchema.virtual('durationLabel').get(function () { return `${this.durationHours}h • ${this.code}`; });

export default mongoose.model('Course', courseSchema);
