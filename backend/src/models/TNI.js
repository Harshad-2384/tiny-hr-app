import mongoose from 'mongoose';
const { Schema } = mongoose;

// Proficiency legend: 5 Having knowledge · 4 Work independently · 3 Work under supervision · 2/1 Training needed
const level = { type: Number, min: 1, max: 5 };
const vopts = { toJSON: { virtuals: true }, toObject: { virtuals: true } };

const itemSchema = new Schema(
  {
    topic: { type: String, required: true, trim: true },
    required: { ...level, default: 3 },
    self: { ...level, default: 1 },
    hod: { ...level, default: 1 },
    inPlan: { type: Boolean, default: false },
    // training-plan fields
    course: { type: Schema.Types.ObjectId, ref: 'Course' },
    plannedDate: Date,
    planStatus: { type: String, enum: ['Planned', 'In Progress', 'Completed'], default: 'Planned' },
    // post-training evaluation fields
    evaluation: { preScore: Number, postScore: Number, evaluatedOn: Date, remarks: String },
  },
  vopts
);

// Gap = Required − HOD rating (floored at 0).  0 → No Gap · 1 → Monitor · ≥2 → Training Required
itemSchema.virtual('gap').get(function () { return Math.max(0, this.required - this.hod); });
itemSchema.virtual('gapLabel').get(function () {
  const g = this.gap;
  return g === 0 ? '0 - No Gap' : g === 1 ? '1 - Monitor' : `${g} - Training Required`;
});
itemSchema.virtual('trainingRequired').get(function () { return this.gap >= 2; });

const sectionSchema = new Schema(
  {
    code: { type: String, required: true }, // A, B, C
    title: { type: String, required: true }, // "Technical / Functional Skill Development"
    items: [itemSchema],
  },
  vopts
);
sectionSchema.virtual('trainingRequiredCount').get(function () {
  return this.items.filter((i) => i.trainingRequired).length;
});

const tniSchema = new Schema(
  {
    employee: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    year: { type: Number, required: true },
    matrixStatus: { type: String, enum: ['Draft', 'Submitted', 'Approved'], default: 'Draft' },
    sections: [sectionSchema],
  },
  { timestamps: true, ...vopts }
);
tniSchema.index({ employee: 1, year: 1 }, { unique: true });

export default mongoose.model('TNI', tniSchema);
