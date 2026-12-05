import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout.jsx';
import EmployeesPage from './pages/employees/EmployeesPage.jsx';
import DepartmentsPage from './pages/departments/DepartmentsPage.jsx';
import AdminDashboard from './pages/dashboard/AdminDashboard.jsx';
import TrainingPage from './pages/training/TrainingPage.jsx';
import TniPage from './pages/tni/TniPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<AdminDashboard />} />
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/training" element={<TrainingPage />} />
        <Route path="/tni" element={<TniPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
