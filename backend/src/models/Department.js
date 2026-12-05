import mongoose from 'mongoose';
const { Schema } = mongoose;
const opts = { toJSON: { virtuals: true }, toObject: { virtuals: true } };

const kpiSchema = new Schema({
  name: { type: String, required: true },
  target: { type: Number, default: 0 },
  actual: { type: Number, default: 0 },
  unit: { type: String, default: '%' },
  weight: { type: Number, default: 0 },
}, opts);
// Achievement % = actual / target * 100 (matches the reference UI: 92/95 -> 97%)
kpiSchema.virtual('achievement').get(function () {
  return this.target ? Math.round((this.actual / this.target) * 100) : 0;
});

const criteriaSchema = new Schema({
  criteria: { type: String, required: true },
  max: { type: Number, default: 10 },
  weight: { type: Number, default: 0 },
  actual: { type: Number, default: 0 },
}, opts);

const monthSchema = new Schema({
  month: String,
  salary: Number,
  sales: Number,
  budget: Number,
}, { _id: false });

const departmentSchema = new Schema(
  {
    deptId: { type: String, unique: true, index: true }, // DPT-01
    name: { type: String, required: [true, 'Department name is required'], unique: true, trim: true },
    hod: { type: Schema.Types.ObjectId, ref: 'Employee' },
    budget: { type: Number, default: 0, min: 0 }, // stored in ₹ (UI shows ₹ Lakhs)
    description: { type: String, default: '' },
    openPositions: { type: Number, default: 0 },
    kpis: [kpiSchema],
    hodRatingCriteria: [criteriaSchema],
    monthlyFinancials: [monthSchema],
  },
  { timestamps: true, ...opts }
);

// Σ (actual / max × weight) → score out of 100 (weights should total 100)
departmentSchema.virtual('hodScore').get(function () {
  const s = (this.hodRatingCriteria || []).reduce((t, c) => t + (c.max ? (c.actual / c.max) * c.weight : 0), 0);
  return Math.round(s * 10) / 10;
});

export default mongoose.model('Department', departmentSchema);
