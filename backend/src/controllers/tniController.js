import TNI from '../models/TNI.js';
import Employee from '../models/Employee.js';
import { asyncHandler, httpError } from '../middleware/errorHandler.js';

const pop = [{ path: 'employee', select: 'fullName employeeId designation education companyExperience totalExperience' }, { path: 'department', select: 'name' }];
const must = (t) => { if (!t) throw httpError(404, 'TNI record not found'); return t; };

const DEFAULT_SECTIONS = [
  { code: 'A', title: 'Technical / Functional Skill Development', items: [{ topic: 'Core process knowledge', required: 3 }] },
  { code: 'B', title: 'Behavioural & Soft Skills', items: [{ topic: 'Communication & Reporting', required: 3 }] },
  { code: 'C', title: 'Safety, Quality & Compliance', items: [{ topic: 'EHS & Statutory Compliance', required: 4 }] },
];

// GET /api/tni?employee=<id>&year=2026 → competency matrix (auto-created as Draft if absent)
export const getMatrix = asyncHandler(async (req, res) => {
  const { employee, year = new Date().getFullYear() } = req.query;
  if (!employee) throw httpError(400, 'employee is required');
  const emp = await Employee.findById(employee);
  if (!emp) throw httpError(404, 'Employee not found');
  let tni = await TNI.findOne({ employee, year });
  if (!tni) tni = await TNI.create({ employee, department: emp.department, year, sections: DEFAULT_SECTIONS });
  res.json(await tni.populate(pop));
});

// GET /api/tni/heatmap?department=<id>&year=2026 → Gap Heatmap (employees × topics)
export const heatmap = asyncHandler(async (req, res) => {
  const { department, year = new Date().getFullYear() } = req.query;
  const f = { year: +year };
  if (department) f.department = department;
  const records = await TNI.find(f).populate('employee', 'fullName employeeId');
  const topics = [...new Set(records.flatMap((t) => t.sections.flatMap((s) => s.items.map((i) => i.topic))))];
  const rows = records.map((t) => {
    const gaps = {};
    t.sections.forEach((s) => s.items.forEach((i) => { gaps[i.topic] = i.gap; }));
    return { tniId: t._id, employee: t.employee?.fullName, employeeId: t.employee?.employeeId, gaps };
  });
  res.json({ topics, rows });
});

export const getById = asyncHandler(async (req, res) => res.json(must(await TNI.findById(req.params.id).populate(pop))));

// PATCH /api/tni/:id  { matrixStatus }
export const updateMatrix = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findByIdAndUpdate(req.params.id, { matrixStatus: req.body.matrixStatus }, { new: true, runValidators: true }));
  res.json(await tni.populate(pop));
});

// POST /api/tni/:id/sections  { code, title }
export const addSection = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findById(req.params.id));
  tni.sections.push({ code: req.body.code, title: req.body.title, items: [] });
  await tni.save();
  res.status(201).json(tni);
});

// POST /api/tni/:id/sections/:sectionId/items  { topic, required, self, hod }
export const addItem = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findById(req.params.id));
  const section = tni.sections.id(req.params.sectionId);
  if (!section) throw httpError(404, 'Section not found');
  section.items.push(req.body);
  await tni.save();
  res.status(201).json(tni);
});

const findItem = (tni, itemId) => {
  for (const s of tni.sections) { const i = s.items.id(itemId); if (i) return { section: s, item: i }; }
  throw httpError(404, 'Item not found');
};

// PATCH /api/tni/:id/items/:itemId  → edit topic / required / self / hod / plan + evaluation fields
export const updateItem = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findById(req.params.id));
  const { item } = findItem(tni, req.params.itemId);
  const allowed = ['topic', 'required', 'self', 'hod', 'inPlan', 'course', 'plannedDate', 'planStatus', 'evaluation'];
  allowed.forEach((k) => { if (req.body[k] !== undefined) item[k] = req.body[k]; });
  await tni.save();
  res.json(tni);
});

export const deleteItem = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findById(req.params.id));
  const { section, item } = findItem(tni, req.params.itemId);
  section.items.pull(item._id);
  await tni.save();
  res.json(tni);
});

// GET /api/tni/:id/plan → "Training Plan" tab: items flagged "In Plan" (or ones that require training)
export const trainingPlan = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findById(req.params.id).populate('sections.items.course', 'title code durationHours'));
  const plan = tni.sections.flatMap((s) => s.items.filter((i) => i.inPlan || i.trainingRequired).map((i) => ({
    itemId: i._id, section: s.code, topic: i.topic, gap: i.gap, gapLabel: i.gapLabel, inPlan: i.inPlan,
    course: i.course, plannedDate: i.plannedDate, planStatus: i.planStatus,
  })));
  res.json(plan);
});

// GET /api/tni/:id/evaluation → "Evaluation" tab: post-training scores for planned items
export const evaluation = asyncHandler(async (req, res) => {
  const tni = must(await TNI.findById(req.params.id));
  res.json(tni.sections.flatMap((s) => s.items.filter((i) => i.inPlan).map((i) => ({
    itemId: i._id, section: s.code, topic: i.topic, hod: i.hod, planStatus: i.planStatus, ...(i.evaluation?.toObject?.() || {}),
  }))));
});
