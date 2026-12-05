import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import Review from '../models/Review.js';
import Cycle from '../models/Cycle.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const sum = (a, f = (x) => x) => a.reduce((t, x) => t + f(x), 0);
const round1 = (n) => Math.round(n * 10) / 10;
const ACTIVITY_TEXT = {
  Submitted: 'submitted self-review',
  Approved: 'approved review for',
  'Rework Requested': 'requested rework on review of',
  'Under Review': 'started review cycle for',
  Draft: 'saved draft for',
};

// GET /api/dashboard → everything the Admin Dashboard page renders
export const getDashboard = asyncHandler(async (_req, res) => {
  const [cycle, employees, depts, reviews] = await Promise.all([
    Cycle.findOne({ isActive: true }).lean(),
    Employee.find().lean(),
    Department.find().populate('hod', 'fullName').lean(),
    Review.find().populate('employee', 'fullName employeeId').populate('department', 'name').sort({ updatedAt: -1 }).lean(),
  ]);
  const working = employees.filter((e) => e.status !== 'Inactive');
  const daysRemaining = cycle?.endDate ? Math.max(0, Math.ceil((new Date(cycle.endDate) - Date.now()) / 864e5)) : null;

  // --- KPI cards
  const kpis = {
    totalEmployees: employees.length,
    activeReviews: reviews.filter((r) => r.status !== 'Approved').length,
    pendingApprovals: reviews.filter((r) => ['Submitted', 'Under Review'].includes(r.status)).length,
    completedReviews: reviews.filter((r) => r.status === 'Approved').length,
  };

  // --- Department review activity (completed reviews + avg rating per dept)
  const departmentActivity = depts.map((d) => {
    const dEmps = employees.filter((e) => String(e.department) === String(d._id));
    const completed = reviews.filter((r) => String(r.department?._id) === String(d._id) && r.status === 'Approved').length;
    return { department: d.name, completed, avgRating: dEmps.length ? round1(sum(dEmps, (e) => e.rating) / dEmps.length) : 0 };
  });

  // --- Rating distribution donut
  const bandDefs = [
    ['Outstanding', (r) => r >= 4.5], ['Exceeds', (r) => r >= 4 && r < 4.5], ['Meets', (r) => r >= 3 && r < 4],
    ['Below', (r) => r >= 2 && r < 3], ['Unsat', (r) => r < 2],
  ];
  const ratingDistribution = bandDefs.map(([label, fn]) => ({ label, count: working.filter((e) => fn(e.rating)).length }));

  // --- Recent activity feed
  const recentActivity = reviews.slice(0, 5).map((r) => ({
    reviewId: r.reviewId, employee: r.employee?.fullName, status: r.status,
    message: `${ACTIVITY_TEXT[r.status] || 'updated'} ${r.employee?.fullName || ''}`.trim(), at: r.updatedAt,
  }));

  // --- Pending approvals table (next due first)
  const pendingApprovals = [...reviews].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5).map((r) => ({
    id: r._id, reviewId: r.reviewId, employee: r.employee?.fullName, department: r.department?.name,
    status: r.status, progress: r.progress, dueDate: r.dueDate,
  }));

  // --- Department overview
  const perDept = depts.map((d) => {
    const list = working.filter((e) => String(e.department) === String(d._id));
    const salaryCost = sum(list, (e) => e.ctc);
    return { department: d.name, headcount: list.length, salaryCost, avgCtc: list.length ? Math.round(salaryCost / list.length) : 0 };
  });
  const totalCtc = sum(working, (e) => e.ctc);
  const bands = [['<3L', 0, 3e5], ['3–6L', 3e5, 6e5], ['6–10L', 6e5, 10e5], ['10–15L', 10e5, 15e5], ['15L+', 15e5, Infinity]];

  res.json({
    cycle: cycle && { name: cycle.name, ownerName: cycle.ownerName, daysRemaining, targetRating: cycle.targetRating },
    kpis,
    departmentActivity,
    ratingDistribution,
    performanceTrend: (cycle?.trend || []).map((t) => ({ ...t, target: cycle.targetRating })),
    recentActivity,
    pendingApprovals,
    departmentOverview: {
      totals: {
        totalDepartments: depts.length,
        totalHeadcount: working.length,
        monthlyPayout: Math.round(totalCtc / 12),
        averageCtc: working.length ? Math.round(totalCtc / working.length) : 0,
        highestCtcDept: [...perDept].sort((a, b) => b.avgCtc - a.avgCtc)[0]?.department,
        largestDept: [...perDept].sort((a, b) => b.headcount - a.headcount)[0]?.department,
      },
      headcountAndAvgCtc: perDept.map(({ department, headcount, avgCtc }) => ({ department, headcount, avgCtc })),
      salaryDistribution: perDept.map(({ department, salaryCost }) => ({ department, salaryCost })),
      packageBands: bands.map(([band, lo, hi]) => ({ band, count: working.filter((e) => e.ctc >= lo && e.ctc < hi).length })),
      topDepartmentsBySalary: [...perDept].sort((a, b) => b.salaryCost - a.salaryCost).slice(0, 5).map(({ department, salaryCost }) => ({ department, salaryCost })),
    },
  });
});

// POST /api/dashboard/cycles  → "Start new cycle"
export const startCycle = asyncHandler(async (req, res) => {
  const { name, ownerName = 'HR Admin', days = 30, targetRating = 4 } = req.body;
  await Cycle.updateMany({}, { isActive: false });
  const cycle = await Cycle.create({ name, ownerName, targetRating, isActive: true, startDate: new Date(), endDate: new Date(Date.now() + days * 864e5), trend: [] });
  res.status(201).json(cycle);
});

// GET /api/dashboard/export → "Export report" (CSV of reviews)
export const exportReport = asyncHandler(async (_req, res) => {
  const rows = await Review.find().populate('employee', 'fullName').populate('department', 'name').sort({ reviewId: 1 });
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = rows.map((r) => [r.reviewId, r.employee?.fullName, r.department?.name, r.cycle, r.status, r.progress, r.dueDate?.toISOString().slice(0, 10)].map(cell).join(','));
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="review-report.csv"');
  res.send(['Review ID,Employee,Department,Cycle,Status,Progress %,Due', ...lines].join('\n'));
});
