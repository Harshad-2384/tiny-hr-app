import Course from '../models/Course.js';
import Employee from '../models/Employee.js';
import { asyncHandler, httpError } from '../middleware/errorHandler.js';
import { nextId } from '../utils/nextId.js';

const populateEmp = { path: 'assignments.employee', select: 'fullName employeeId designation' };
const find = (id) => Course.findById(id).populate(populateEmp);
const must = (c) => { if (!c) throw httpError(404, 'Course not found'); return c; };

// GET /api/courses?q=&category=&status=
export const listCourses = asyncHandler(async (req, res) => {
  const f = {};
  if (req.query.q) f.title = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (req.query.category) f.category = req.query.category;
  if (req.query.status) f.status = req.query.status;
  res.json(await Course.find(f).populate(populateEmp).sort({ code: 1 }));
});

export const getCourse = asyncHandler(async (req, res) => res.json(must(await find(req.params.id))));

export const createCourse = asyncHandler(async (req, res) => {
  const code = await nextId(Course, 'code', 'TR-', 3, 101);
  const { assignments, ...body } = req.body;
  const c = await Course.create({ ...body, code });
  res.status(201).json(c);
});

export const updateCourse = asyncHandler(async (req, res) => {
  const { code, assignments, _id, ...body } = req.body;
  must(await Course.findByIdAndUpdate(req.params.id, body, { new: true, runValidators: true }));
  res.json(await find(req.params.id));
});

export const deleteCourse = asyncHandler(async (req, res) => {
  must(await Course.findByIdAndDelete(req.params.id));
  res.json({ message: 'Course deleted' });
});

// POST /api/courses/:id/assignments  { employee }
export const assignEmployee = asyncHandler(async (req, res) => {
  const course = must(await Course.findById(req.params.id));
  if (!(await Employee.exists({ _id: req.body.employee }))) throw httpError(404, 'Employee not found');
  if (course.assignments.some((a) => String(a.employee) === req.body.employee)) throw httpError(409, 'Employee already assigned');
  course.assignments.push({ employee: req.body.employee });
  await course.save();
  res.status(201).json(await find(course._id));
});

// PATCH /api/courses/:id/assignments/:employeeId  { progress?, proficiency? }
export const updateAssignment = asyncHandler(async (req, res) => {
  const course = must(await Course.findById(req.params.id));
  const a = course.assignments.find((x) => String(x.employee) === req.params.employeeId);
  if (!a) throw httpError(404, 'Assignment not found');
  if (req.body.progress !== undefined) a.progress = req.body.progress;
  if (req.body.proficiency !== undefined) a.proficiency = req.body.proficiency;
  await course.save();
  res.json(await find(course._id));
});

export const removeAssignment = asyncHandler(async (req, res) => {
  const course = must(await Course.findById(req.params.id));
  course.assignments = course.assignments.filter((x) => String(x.employee) !== req.params.employeeId);
  await course.save();
  res.json(await find(course._id));
});
