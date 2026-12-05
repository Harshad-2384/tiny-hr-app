import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import Course from '../models/Course.js';
import TNI from '../models/TNI.js';
import Review from '../models/Review.js';
import Cycle from '../models/Cycle.js';

// deterministic pseudo-random so every seed run gives the same data
let s = 42;
const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const pick = (a) => a[Math.floor(rand() * a.length)];
const between = (a, b) => Math.round(a + rand() * (b - a));
const L = 1e5; // 1 lakh
const day = 864e5;

const DEPTS = [
  { name: 'Polymer R&D', hod: 'R. Krishnan', budgetL: 120, open: 4, description: 'Polymer formulation, compounding trials and new product development.',
    roles: [['Polymer Scientist', 8, 14], ['Process Chemist', 6, 10], ['R&D Technician', 3, 5]],
    topics: ['Polymer Chemistry Fundamentals', 'Injection Moulding Process', 'Extrusion Process Control', 'Rheology & Melt Flow Analysis', 'DOE & Formulation Trials'] },
  { name: 'Production', hod: 'S. Pillai', budgetL: 185, open: 6, description: 'Extrusion, moulding and compounding lines across all units.',
    roles: [['Line Supervisor', 5, 8], ['Extrusion Operator', 3, 5], ['Shift Engineer', 6, 10]],
    topics: ['Extrusion Line Operation', 'Changeover & Downtime Reduction', 'Machine Parameter Setting', 'Material Handling & Storage', 'Lean Shopfloor Practices'] },
  { name: 'Quality Control', hod: 'Neha Bhatt', budgetL: 72, open: 2, description: 'Incoming, in-process and final inspection; lab testing and audits.',
    roles: [['QC Analyst', 4, 7], ['Lab Chemist', 5, 8], ['Quality Engineer', 6, 10]],
    topics: ['ISO 9001 Process Control', 'Tensile & Impact Testing', 'SPC & Control Charts', 'Root Cause Analysis (8D)', 'Calibration & MSA'] },
  { name: 'Supply Chain', hod: 'L. Iyer', budgetL: 91, open: 3, description: 'Procurement, logistics, warehousing and vendor management.',
    roles: [['Procurement Lead', 8, 12], ['Logistics Executive', 3, 6], ['Stores Officer', 3, 5]],
    topics: ['Vendor Evaluation & Negotiation', 'Inventory Planning', 'Warehouse Safety', 'ERP Material Management', 'Import / Export Compliance'] },
  { name: 'Maintenance', hod: 'Vikas D.', budgetL: 54, open: 2, description: 'Preventive and predictive maintenance for extruders, moulders and utilities.',
    roles: [['Reliability Engineer', 6, 10], ['Maintenance Technician', 3, 5], ['Electrical Engineer', 5, 9]],
    topics: ['Preventive Maintenance Planning', 'Hydraulics & Pneumatics', 'Vibration Analysis', 'PLC Troubleshooting', 'Lockout / Tagout'] },
  { name: 'HR & Admin', hod: 'Priya Shetty', budgetL: 32, open: 1, description: 'Talent, payroll, training administration and statutory compliance.',
    roles: [['HR Business Partner', 7, 11], ['Payroll Executive', 3, 6], ['Admin Executive', 3, 5]],
    topics: ['Labour Law & Compliance', 'Performance Management', 'Competency Mapping Methodology', 'Payroll Systems', 'Employee Engagement'] },
];

const NAMED = [
  ['PX-1042', 'Anita Verma', 'Polymer R&D', 'Senior Polymer Scientist', 'R. Krishnan', 'Active', '2019-04-12', 4.6, 'Top Performers'],
  ['PX-1108', 'Manoj Pillai', 'Production', 'Line Supervisor', 'S. Pillai', 'Active', '2017-09-03', 4.1, 'Core Performers'],
  ['PX-1177', 'Devika Rao', 'Quality Control', 'QC Analyst', 'Neha Bhatt', 'Active', '2021-01-22', 3.9, 'Core Performers'],
  ['PX-1203', 'Arjun Mehta', 'Supply Chain', 'Procurement Lead', 'L. Iyer', 'On Leave', '2018-06-18', 4.0, 'Core Performers'],
  ['PX-1244', 'Sneha Kulkarni', 'Maintenance', 'Reliability Engineer', 'Vikas D.', 'Active', '2020-11-09', 4.3, 'Top Performers'],
  ['PX-1280', 'Rahul Nair', 'Polymer R&D', 'Process Chemist', 'R. Krishnan', 'Active', '2022-03-15', 3.7, 'Core Performers'],
  ['PX-1311', 'Priya Shetty', 'HR & Admin', 'HR Business Partner', 'HR Admin', 'Active', '2016-08-01', 4.4, 'Top Performers'],
  ['PX-1342', 'Vivek Sharma', 'Production', 'Extrusion Operator', 'S. Pillai', 'Inactive', '2015-02-27', 3.5, 'Bottom Performers'],
];
const FIRST = ['Amit', 'Kavita', 'Rohan', 'Meera', 'Sanjay', 'Pooja', 'Nikhil', 'Swati', 'Karan', 'Divya', 'Harsh', 'Isha', 'Tanmay', 'Ritu', 'Omkar', 'Shreya', 'Yash', 'Aditi', 'Pranav', 'Neelam'];
const LAST = ['Patil', 'Deshmukh', 'Joshi', 'Kulkarni', 'Gupta', 'Shah', 'Menon', 'Reddy', 'Chavan', 'Bose', 'Naik', 'Sawant', 'Thakur', 'More', 'Desai'];
const UNITS = ['Unit A', 'Unit B', 'Unit C', 'Unit D'];

const bandFor = (r) => (r >= 4.3 ? 'Top Performers' : r < 3.4 ? 'Bottom Performers' : 'Core Performers');
const phone = () => `+91 98${between(10000000, 99999999)}`;

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/polymerx_hr');
  await Promise.all([Employee, Department, Course, TNI, Review, Cycle].map((m) => m.deleteMany({})));

  // 1. Departments (HOD linked after employees exist)
  const depts = await Department.insertMany(DEPTS.map((d, i) => ({
    deptId: `DPT-${String(i + 1).padStart(2, '0')}`, name: d.name, budget: d.budgetL * L, description: d.description, openPositions: d.open,
  })));
  const deptByName = Object.fromEntries(depts.map((d) => [d.name, d]));

  // 2. Employees: HODs + 8 named (from the reference UI) + generated staff
  const docs = [];
  DEPTS.forEach((d, i) => docs.push({
    employeeId: `PX-${1001 + i}`, fullName: d.hod, designation: 'Head of Department', manager: 'Plant Director', isManager: true,
    department: deptByName[d.name]._id, unit: 'Unit A', status: 'Active', joiningDate: new Date(2012 + i, 3, 1), contactNumber: phone(),
    dob: new Date(1975 + i, 5, 14), rating: 4.2, ctc: between(24, 36) * L, performanceBand: 'Top Performers',
    education: 'M.Tech', companyExperience: `${between(10, 14)}y`, totalExperience: `${between(15, 22)} years`,
  }));
  NAMED.forEach(([employeeId, fullName, dept, designation, manager, status, joined, rating, band]) => {
    const role = DEPTS.find((d) => d.name === dept).roles.find((r) => r[0] === designation);
    docs.push({
      employeeId, fullName, designation, manager, department: deptByName[dept]._id, status, joiningDate: new Date(joined), rating, performanceBand: band,
      unit: pick(UNITS), contactNumber: phone(), dob: new Date(1990 + between(-6, 3), between(0, 11), between(1, 28)),
      ctc: role ? between(role[1], role[2]) * L : between(5, 9) * L, isManager: false,
      education: employeeId === 'PX-1042' ? 'B.Tech, Polymer Engineering' : 'B.E. / B.Sc.',
      companyExperience: employeeId === 'PX-1042' ? '7y 3m' : `${between(2, 9)}y`,
      totalExperience: employeeId === 'PX-1042' ? '8 years' : `${between(3, 12)} years`,
    });
  });
  let n = 1400;
  DEPTS.forEach((d) => {
    for (let k = 0; k < 5; k++) {
      const [designation, lo, hi] = pick(d.roles);
      const rating = Math.round((3.2 + rand() * 1.7) * 10) / 10;
      docs.push({
        employeeId: `PX-${n++}`, fullName: `${pick(FIRST)} ${pick(LAST)}`, designation, manager: d.hod, department: deptByName[d.name]._id,
        unit: pick(UNITS), status: rand() < 0.06 ? 'On Leave' : 'Active', joiningDate: new Date(2016 + between(0, 9), between(0, 11), between(1, 28)),
        contactNumber: phone(), dob: new Date(1988 + between(0, 10), between(0, 11), between(1, 28)), rating, performanceBand: bandFor(rating),
        ctc: between(lo, hi) * L, education: pick(['B.Tech', 'B.E.', 'M.Sc.', 'Diploma']), companyExperience: `${between(1, 8)}y`, totalExperience: `${between(2, 12)} years`,
      });
    }
  });
  const emps = await Employee.create(docs);
  const byId = Object.fromEntries(emps.map((e) => [e.employeeId, e]));
  const hodByDept = Object.fromEntries(DEPTS.map((d, i) => [d.name, byId[`PX-${1001 + i}`]]));

  // 3. Department config: HOD, KPIs, HOD rating criteria, 6-month finance series
  for (const d of depts) {
    const members = emps.filter((e) => String(e.department) === String(d._id) && e.status !== 'Inactive');
    const monthlyBase = members.reduce((t, e) => t + e.ctc, 0) / 12;
    d.hod = hodByDept[d.name]._id;
    d.kpis = [
      { name: 'Yield improvement', target: 95, actual: 92, unit: '%', weight: 25 },
      { name: 'Cycle time reduction', target: 15, actual: 12, unit: '%', weight: 20 },
      { name: 'Defect rate', target: 1, actual: 1.4, unit: '%', weight: 25 },
      { name: 'Cost per unit', target: 480, actual: 510, unit: '₹', weight: 30 },
    ];
    d.hodRatingCriteria = [
      { criteria: 'Team retention', max: 10, weight: 30, actual: 8 },
      { criteria: 'Budget discipline', max: 10, weight: 35, actual: 9 },
      { criteria: 'Strategic delivery', max: 10, weight: 35, actual: 8 },
    ];
    d.monthlyFinancials = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((month, i) => ({
      month, salary: Math.round(monthlyBase * (0.94 + i * 0.015)), sales: Math.round(monthlyBase * (1.25 + i * 0.07)), budget: Math.round(d.budget / 12 / 2.2),
    }));
    await d.save();
  }

  // 4. Courses (matches the Training Management reference screens)
  const E = (id, progress, proficiency = 0) => ({ employee: byId[id]._id, progress, proficiency });
  await Course.create([
    { code: 'TR-101', title: 'Chemical Hazard Safety (HAZWOPER)', category: 'Safety', durationHours: 8, status: 'Active', description: 'Mandatory hazardous chemical handling, PPE and spill response.', assignments: [E('PX-1042', 100, 5), E('PX-1108', 80), E('PX-1177', 60)] },
    { code: 'TR-102', title: 'ISO 9001 Process Control', category: 'Quality', durationHours: 6, status: 'Active', description: 'Quality management systems and audit readiness for production lines.', assignments: [E('PX-1177', 70, 3), E('PX-1244', 30)] },
    { code: 'TR-103', title: 'Extrusion Line Operator Cert.', category: 'Production', durationHours: 12, status: 'Active', description: 'Safe operation of LDPE/HDPE extrusion lines including downtime drills.', assignments: [E('PX-1108', 100, 4), E('PX-1342', 100, 3)] },
    { code: 'TR-104', title: 'Lean Six Sigma — Yellow Belt', category: 'Process', durationHours: 10, status: 'Draft', description: 'DMAIC fundamentals applied to polymer manufacturing waste reduction.', assignments: [] },
    { code: 'TR-105', title: 'Forklift & Logistics Safety', category: 'Safety', durationHours: 4, status: 'Active', description: 'Material handling, load limits and warehouse traffic protocols.', assignments: [E('PX-1203', 100, 4)] },
  ]);

  // 5. Performance cycle (powers dashboard header + trend)
  await Cycle.create({
    name: 'Q3 2026', ownerName: 'HR Admin', startDate: new Date(Date.now() - 76 * day), endDate: new Date(Date.now() + 14 * day), targetRating: 4, isActive: true,
    trend: [['Jan', 3.2], ['Feb', 3.4], ['Mar', 3.6], ['Apr', 3.8], ['May', 4.0], ['Jun', 4.2]].map(([month, avgRating]) => ({ month, avgRating })),
  });

  // 6. Reviews: five fixed ones from the reference UI, then generated for ~60% of the rest
  const fixed = [
    ['PX-1042', 'Under Review', 80, 14], ['PX-1108', 'Approved', 100, 10], ['PX-1177', 'Draft', 35, 20],
    ['PX-1203', 'Rework Requested', 60, 17], ['PX-1244', 'Submitted', 100, 12],
  ];
  const STATUSES = ['Draft', 'Submitted', 'Under Review', 'Rework Requested', 'Approved'];
  const reviewDocs = fixed.map(([id, status, progress, d], i) => ({ reviewId: `RV-${2401 + i}`, employee: byId[id]._id, department: byId[id].department, status, progress, dueDate: new Date(Date.now() + d * day) }));
  let rv = 2406;
  emps.filter((e) => !fixed.some((f) => f[0] === e.employeeId) && e.status !== 'Inactive' && rand() < 0.6).forEach((e) => {
    const status = pick(STATUSES);
    reviewDocs.push({ reviewId: `RV-${rv++}`, employee: e._id, department: e.department, status, progress: status === 'Approved' || status === 'Submitted' ? 100 : between(20, 85), dueDate: new Date(Date.now() + between(-3, 25) * day), selfRating: e.rating, managerRating: e.rating });
  });
  await Review.insertMany(reviewDocs);

  // 7. TNI matrices for every non-HOD employee (current year); Anita Verma's first three rows match the UI
  const year = new Date().getFullYear();
  const SOFT = ['Communication & Reporting', 'Team Leadership', 'Problem Solving', 'Time Management'];
  const SAFETY = ['EHS & Statutory Compliance', 'Chemical Hazard Awareness', 'Fire & Emergency Response'];
  const anita = { 'Polymer Chemistry Fundamentals': [3, 3, 3], 'Injection Moulding Process': [3, 2, 1], 'Extrusion Process Control': [3, 1, 2] };
  const mk = (topic, req, fixedRatings) => {
    const [required, self, hod] = fixedRatings || [req, between(1, 5), between(1, 5)];
    return { topic, required, self, hod, inPlan: required - hod >= 2 && rand() < 0.7 };
  };
  const tniDocs = emps.filter((e) => !e.isManager).map((e) => {
    const dept = DEPTS.find((d) => String(deptByName[d.name]._id) === String(e.department));
    return {
      employee: e._id, department: e.department, year, matrixStatus: 'Draft',
      sections: [
        { code: 'A', title: 'Technical / Functional Skill Development', items: dept.topics.map((t) => mk(t, 3, e.employeeId === 'PX-1042' ? anita[t] : null)) },
        { code: 'B', title: 'Behavioural & Soft Skills', items: SOFT.slice(0, 3).map((t) => mk(t, 3)) },
        { code: 'C', title: 'Safety, Quality & Compliance', items: SAFETY.map((t) => mk(t, 4)) },
      ],
    };
  });
  await TNI.create(tniDocs);

  console.log(`Seeded: ${depts.length} departments, ${emps.length} employees, 5 courses, ${reviewDocs.length} reviews, ${tniDocs.length} TNI matrices`);
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
