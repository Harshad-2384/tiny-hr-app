import { NavLink, Outlet } from 'react-router-dom';
import { Building2, GraduationCap, LayoutDashboard, Target, Users } from 'lucide-react';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employees', label: 'Employees', icon: Users },
  { to: '/departments', label: 'Departments', icon: Building2 },
  { to: '/training', label: 'Training', icon: GraduationCap },
  { to: '/tni', label: 'TNI & Competency', icon: Target },
];

export default function AppLayout() {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* fixed dark-blue icon rail */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-14 flex-col items-center gap-1 bg-brand py-4">
        <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-xs font-bold text-white">PX</div>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={label}
            className={({ isActive }) =>
              `relative flex h-10 w-10 items-center justify-center rounded-lg transition ${
                isActive ? 'bg-white/20 text-white' : 'text-blue-200 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} />
                {isActive && <span className="absolute right-0.5 top-1 h-1.5 w-1.5 rounded-full bg-orange-400" />}
              </>
            )}
          </NavLink>
        ))}
      </aside>
      <main className="pl-14">
        <div className="mx-auto max-w-[1400px] p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
