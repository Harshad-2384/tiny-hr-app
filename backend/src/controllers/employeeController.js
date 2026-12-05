import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import Course from '../models/Course.js';
import TNI from '../models/TNI.js';
import Review from '../models/Review.js';
import { asyncHandler, httpError } from '../middleware/errorHandler.js';
import { nextId } from '../utils/nextId.js';

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFilter = (q) => {
  const f = {};
  if (q.q) f.$or = [{ fullName: new RegExp(esc(q.q), 'i') }, { employeeId: new RegExp(esc(q.q), 'i') }];
  if (q.department) f.department = q.department;
  if (q.designation) f.designation = q.designation;
  if (q.status) f.status = q.status;
  return f;
};

// GET /api/employees?q=&department=&designation=&status=&page=&limit=
export const listEmployees = asyncHandler(async (req, res) => {
  const page = Math.max(1, +req.query.page || 1);
  const limit = Math.min(500, +req.query.limit || 100);
  const filter = buildFilter(req.query);
  const [data, total] = await Promise.all([
    Employee.find(filter).populate('department', 'name deptId').sort({ employeeId: 1 }).skip((page - 1) * limit).limit(limit),
    Employee.countDocuments(filter),
  ]);
  res.json({ data, total, page, limit });
});

// GET /api/employees/stats  → header counts + dropdown options
export const employeeStats = asyncHandler(async (_req, res) => {
  const [total, departments, managers, designations] = await Promise.all([
    Employee.countDocuments(),
    Department.countDocuments(),
    Employee.countDocuments({ isManager: true }),
    Employee.distinct('designation'),
  ]);
  res.json({ total, departments, managers, designations: designations.sort(), statuses: ['Active', 'On Leave', 'Inactive'] });
});

// GET /api/employees/export  → CSV download (respects the same filters)
export const exportEmployees = asyncHandler(async (req, res) => {
  const rows = await Employee.find(buildFilter(req.query)).populate('department', 'name').sort({ employeeId: 1 });
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Employee ID', 'Name', 'Email', 'Department', 'Designation', 'Manager', 'Status', 'Joined', 'Rating'];
  const lines = rows.map((e) => [
    e.employeeId, e.fullName, e.email, e.department?.name, e.designation, e.manager, e.status,
    e.joiningDate?.toISOString().slice(0, 10), e.rating,
  ].map(cell).join(','));
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="employees.csv"');
  res.send([head.map(cell).join(','), ...lines].join('\n'));
});

export const getEmployee = asyncHandler(async (req, res) => {
  const emp = await Employee.findById(req.params.id).populate('department', 'name deptId');
  if (!emp) throw httpError(404, 'Employee not found');
  res.json(emp);
});

export const createEmployee = asyncHandler(async (req, res) => {
  const employeeId = await nextId(Employee, 'employeeId', 'PX-', 4, 1001);
  const emp = await Employee.create({ ...req.body, employeeId });
  res.status(201).json(await emp.populate('department', 'name deptId'));
});

export const updateEmployee = asyncHandler(async (req, res) => {
  const { employeeId, _id, ...body } = req.body; // ID is immutable
  const emp = await Employee.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true }).populate('department', 'name deptId');
  if (!emp) throw httpError(404, 'Employee not found');
  res.json(emp);
});

export const deleteEmployee = asyncHandler(async (req, res) => {
  const emp = await Employee.findByIdAndDelete(req.params.id);
  if (!emp) throw httpError(404, 'Employee not found');
  await Promise.all([
    Course.updateMany({}, { $pull: { assignments: { employee: emp._id } } }),
    TNI.deleteMany({ employee: emp._id }),
    Review.deleteMany({ employee: emp._id }),
    Department.updateMany({ hod: emp._id }, { $unset: { hod: 1 } }),
  ]);
  res.json({ message: 'Employee deleted' });
});
