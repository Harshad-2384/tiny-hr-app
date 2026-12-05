import mongoose from 'mongoose';
const { Schema } = mongoose;

const employeeSchema = new Schema(
  {
    employeeId: { type: String, unique: true, index: true }, // PX-1042
    fullName: { type: String, required: [true, 'Full name is required'], trim: true },
    email: { type: String, lowercase: true, trim: true },
    designation: { type: String, required: [true, 'Designation is required'], trim: true },
    manager: { type: String, trim: true, default: '' },
    isManager: { type: Boolean, default: false },
    department: { type: Schema.Types.ObjectId, ref: 'Department', index: true },
    unit: { type: String, default: 'Unit A' }, // used by Unit-wise Distribution chart
    status: { type: String, enum: ['Active', 'On Leave', 'Inactive'], default: 'Active', index: true },
    joiningDate: { type: Date, default: Date.now },
    contactNumber: { type: String, trim: true },
    dob: { type: Date },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    ctc: { type: Number, min: 0, default: 0 }, // annual CTC in ₹
    performanceBand: { type: String, enum: ['Top Performers', 'Core Performers', 'Bottom Performers'], default: 'Core Performers' },
    education: String,
    companyExperience: String,
    totalExperience: String,
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

employeeSchema.virtual('initials').get(function () {
  return this.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
});

employeeSchema.pre('validate', function (next) {
  if (!this.email && this.employeeId) this.email = `${this.employeeId.toLowerCase()}@polymerx.com`;
  next();
});

export default mongoose.model('Employee', employeeSchema);
