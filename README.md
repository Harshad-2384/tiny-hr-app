PolymerX HR — Training & Training Need Identification (TNI)

A MERN-stack web app for managing employees, departments, training courses and competency-based training needs, built from the CoReCo internship assignment.

Stack: MongoDB (Atlas) · Express · React 18 (Vite) · Node.js · Tailwind CSS · Recharts

Features
Module	What it does
Admin Dashboard	Review-cycle header, KPI cards, department review activity, rating distribution, performance trend, recent activity, pending approvals, department overview charts, CSV export, start a new cycle
Employees	Listing with search and filters (department, designation, status), Add / Edit / Delete, CSV export
Departments	Department list with Add / Edit / Delete; Department Dashboard with KPI cards, 5 charts, editable Department KPIs and HOD Rating Criteria, "Save KPI Configuration"
Training	Course cards with search, New / Edit course, Manage dialog to assign employees, track progress and record 5-star proficiency
TNI & Competency Mapping	Competency Matrix (Required / Self / HOD ratings with automatic gap), Training Plan, Post-training Evaluation, Gap Heatmap
Business rules (calculated on the server)
TNI gap = max(0, Required − HOD). 0 = No Gap, 1 = Monitor, 2+ = Training Required (Training? = Yes)
KPI achievement % = Actual ÷ Target × 100
HOD score = Σ (Actual ÷ Max × Weight), out of 100
Budget utilised % = department salary cost ÷ department budget
Course completion = average progress of all assignments
Money is stored in rupees and displayed as ₹ Lakhs / Crore
Project structure
hr-tni-app/
├── backend/
│   ├── server.js
│   └── src/
│       ├── config/        db connection
│       ├── controllers/   employee, department, course, review, dashboard, tni
│       ├── middleware/    error handling
│       ├── models/        Employee, Department, Course, TNI, Review, Cycle
│       ├── routes/        all REST routes (/api)
│       ├── seed/          seed.js (sample data), clearEmployees.js
│       └── utils/
└── frontend/
    └── src/
        ├── api/           axios client
        ├── components/    layout (sidebar), ui (modal, cards, tabs...)
        ├── lib/           formatters (₹ Lakhs / Crore, dates)
        └── pages/         employees, departments, dashboard, training, tni
Getting started
Prerequisites
Node.js 18 or newer
A MongoDB database: local MongoDB, or a free MongoDB Atlas cluster
1. Backend
bash
cd backend
cp .env.example .env        # Windows CMD: copy .env.example .env
npm install

Edit backend/.env and set your own values:

PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/polymerx_hr
CLIENT_URL=http://localhost:5173

Load the sample data and start the server:

bash
npm run seed
npm run dev

The API runs at http://localhost:5000 (health check: /api/health).

2. Frontend
bash
cd frontend
npm install
npm run dev

Open http://localhost:5173. Vite proxies /api requests to the backend, so no extra CORS setup is needed.

Useful scripts (backend)
Command	Purpose
npm run dev	Start the API with auto-reload
npm run seed	Wipe the database and load sample data
npm run clear:employees	Delete all employees and their reviews, TNI matrices and course assignments
REST API (base /api)
Module	Endpoints
Employees	GET /employees · GET /employees/stats · GET /employees/export · POST /employees · GET/PUT/DELETE /employees/:id
Departments	GET/POST /departments · GET/PUT/DELETE /departments/:id · GET /departments/:id/dashboard · PUT /departments/:id/config
Dashboard	GET /dashboard · GET /dashboard/export · POST /dashboard/cycles
Reviews	GET/POST /reviews · GET/PUT/DELETE /reviews/:id · PATCH /reviews/:id/status
Training	GET/POST /courses · GET/PUT/DELETE /courses/:id · POST /courses/:id/assignments · PATCH/DELETE /courses/:id/assignments/:employeeId
TNI	GET /tni?employee=&year= · GET /tni/heatmap · GET/PATCH /tni/:id · POST /tni/:id/sections · POST /tni/:id/sections/:sectionId/items · PATCH/DELETE /tni/:id/items/:itemId · GET /tni/:id/plan · GET /tni/:id/evaluation
Troubleshooting
ECONNREFUSED 127.0.0.1:27017 — MongoDB is not running locally, or MONGO_URI in .env is missing. Check that the file is named .env (not .env.example).
querySrv ENOTFOUND / queryTxt ETIMEOUT — wrong Atlas cluster address, or your network's DNS cannot resolve mongodb+srv. The backend sets Google DNS (8.8.8.8) in src/config/db.js to work around this.
bad auth — wrong Atlas username or password. Special characters in the password must be URL-encoded.
Atlas connection times out — add your IP (or 0.0.0.0/0 for development) under Network Access, and make sure the cluster is not paused.
Cannot delete a department — it still has employees; reassign or remove them first