import Department from '../models/Department.js';
import Employee from '../models/Employee.js';
import { asyncHandler, httpError } from '../middleware/errorHandler.js';
import { nextId } from '../utils/nextId.js';

const group = (arr, keyFn) => arr.reduce((m, x) => { const k = keyFn(x); (m[k] ||= []).push(x); return m; }, {});
const sum = (a, f = (x) => x) => a.reduce((t, x) => t + f(x), 0);

// GET /api/departments → list with live employee counts
export const listDepartments = asyncHandler(async (_req, res) => {
  const [depts, counts] = await Promise.all([
    Department.find().populate('hod', 'fullName employeeId').sort({ deptId: 1 }),
    Employee.aggregate([{ $group: { _id: '$department', n: { $sum: 1 } } }]),
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(depts.map((d) => ({ ...d.toJSON(), employeeCount: map[String(d._id)] || 0 })));
});

export const getDepartment = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id).populate('hod', 'fullName employeeId');
  if (!d) throw httpError(404, 'Department not found');
  res.json(d);
});

export const createDepartment = asyncHandler(async (req, res) => {
  const deptId = await nextId(Department, 'deptId', 'DPT-', 2, 1);
  const d = await Department.create({ ...req.body, deptId });
  res.status(201).json(await d.populate('hod', 'fullName employeeId'));
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const { deptId, _id, kpis, hodRatingCriteria, monthlyFinancials, ...body } = req.body;
  const d = await Department.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true }).populate('hod', 'fullName employeeId');
  if (!d) throw httpError(404, 'Department not found');
  res.json(d);
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  if (await Employee.exists({ department: req.params.id })) throw httpError(409, 'Reassign or remove employees before deleting this department');
  const d = await Department.findByIdAndDelete(req.params.id);
  if (!d) throw httpError(404, 'Department not found');
  res.json({ message: 'Department deleted' });
});

// PUT /api/departments/:id/config  → "Save KPI Configuration" button
export const saveConfig = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id);
  if (!d) throw httpError(404, 'Department not found');
  if (Array.isArray(req.body.kpis)) d.kpis = req.body.kpis;
  if (Array.isArray(req.body.hodRatingCriteria)) d.hodRatingCriteria = req.body.hodRatingCriteria;
  await d.save();
  res.json({ kpis: d.kpis, hodRatingCriteria: d.hodRatingCriteria, hodScore: d.hodScore });
});

// GET /api/departments/:id/dashboard
export const departmentDashboard = asyncHandler(async (req, res) => {
  const d = await Department.findById(req.params.id).populate('hod', 'fullName');
  if (!d) throw httpError(404, 'Department not found');
  const emps = await Employee.find({ department: d._id, status: { $ne: 'Inactive' } }).lean();

  const totalSalaryCost = sum(emps, (e) => e.ctc);
  const byDesig = Object.entries(group(emps, (e) => e.designation)).map(([designation, list]) => ({
    designation, count: list.length, avgCtc: Math.round(sum(list, (e) => e.ctc) / list.length),
  })).sort((a, b) => a.avgCtc - b.avgCtc);
  const byUnit = Object.entries(group(emps, (e) => e.unit || 'Unassigned')).map(([unit, l]) => ({ unit, count: l.length })).sort((a, b) => a.unit.localeCompare(b.unit));
  const bands = ['Top Performers', 'Core Performers', 'Bottom Performers'].map((band) => ({ band, employees: emps.filter((e) => e.performanceBand === band).length }));

  res.json({
    department: { id: d._id, name: d.name, deptId: d.deptId, hod: d.hod?.fullName || null },
    kpiCards: {
      totalEmployees: emps.length,
      totalSalaryCost,
      budgetUtilized: d.budget ? Math.round((totalSalaryCost / d.budget) * 100) : 0,
      openPositions: d.openPositions,
    },
    salaryVsSalesVsBudget: d.monthlyFinancials,
    designationAvgCtc: byDesig.map(({ designation, avgCtc }) => ({ designation, avgCtc })),
    designationHeadcount: byDesig.map(({ designation, count }) => ({ designation, count })),
    unitDistribution: byUnit,
    performanceBands: bands,
    departmentKpis: d.kpis,
    hodRating: { criteria: d.hodRatingCriteria, totalScore: d.hodScore },
  });
});
