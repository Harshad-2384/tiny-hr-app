import { Router } from 'express';
import * as emp from '../controllers/employeeController.js';
import * as dept from '../controllers/departmentController.js';
import * as course from '../controllers/courseController.js';
import * as review from '../controllers/reviewController.js';
import * as dash from '../controllers/dashboardController.js';
import * as tni from '../controllers/tniController.js';

const r = Router();

// ---- Employees
r.get('/employees', emp.listEmployees);
r.get('/employees/stats', emp.employeeStats);
r.get('/employees/export', emp.exportEmployees);
r.post('/employees', emp.createEmployee);
r.get('/employees/:id', emp.getEmployee);
r.put('/employees/:id', emp.updateEmployee);
r.delete('/employees/:id', emp.deleteEmployee);

// ---- Departments
r.get('/departments', dept.listDepartments);
r.post('/departments', dept.createDepartment);
r.get('/departments/:id', dept.getDepartment);
r.put('/departments/:id', dept.updateDepartment);
r.delete('/departments/:id', dept.deleteDepartment);
r.get('/departments/:id/dashboard', dept.departmentDashboard);
r.put('/departments/:id/config', dept.saveConfig);

// ---- Admin dashboard
r.get('/dashboard', dash.getDashboard);
r.get('/dashboard/export', dash.exportReport);
r.post('/dashboard/cycles', dash.startCycle);

// ---- Reviews
r.get('/reviews', review.listReviews);
r.post('/reviews', review.createReview);
r.get('/reviews/:id', review.getReview);
r.put('/reviews/:id', review.updateReview);
r.patch('/reviews/:id/status', review.setReviewStatus);
r.delete('/reviews/:id', review.deleteReview);

// ---- Training management
r.get('/courses', course.listCourses);
r.post('/courses', course.createCourse);
r.get('/courses/:id', course.getCourse);
r.put('/courses/:id', course.updateCourse);
r.delete('/courses/:id', course.deleteCourse);
r.post('/courses/:id/assignments', course.assignEmployee);
r.patch('/courses/:id/assignments/:employeeId', course.updateAssignment);
r.delete('/courses/:id/assignments/:employeeId', course.removeAssignment);

// ---- TNI & competency mapping
r.get('/tni', tni.getMatrix);
r.get('/tni/heatmap', tni.heatmap);
r.get('/tni/:id', tni.getById);
r.patch('/tni/:id', tni.updateMatrix);
r.post('/tni/:id/sections', tni.addSection);
r.post('/tni/:id/sections/:sectionId/items', tni.addItem);
r.patch('/tni/:id/items/:itemId', tni.updateItem);
r.delete('/tni/:id/items/:itemId', tni.deleteItem);
r.get('/tni/:id/plan', tni.trainingPlan);
r.get('/tni/:id/evaluation', tni.evaluation);

export default r;
