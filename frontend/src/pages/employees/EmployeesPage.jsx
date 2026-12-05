import { useCallback, useEffect, useState } from 'react';
import { Download, MoreHorizontal, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import EmployeeModal from './EmployeeModal.jsx';
import { fmtDate } from '../../lib/format';

const select = 'rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 outline-none focus:border-brand-600';

export default function EmployeesPage() {
  const [filters, setFilters] = useState({ q: '', department: '', designation: '', status: '' });
  const [search, setSearch] = useState(''); // debounced into filters.q
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState({ total: 0, departments: 0, managers: 0, designations: [], statuses: [] });
  const [departments, setDepartments] = useState([]);
  const [modal, setModal] = useState(null); // null | {} (add) | employee (edit)
  const [menuId, setMenuId] = useState(null);
  const [error, setError] = useState('');

  const loadList = useCallback(async () => {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const { data } = await api.get('/employees', { params });
      setRows(data.data);
      setTotal(data.total);
      setError('');
    } catch (e) { setError(errMsg(e)); }
  }, [filters]);

  const loadMeta = useCallback(async () => {
    const [s, d] = await Promise.all([api.get('/employees/stats'), api.get('/departments')]);
    setStats(s.data);
    setDepartments(d.data);
  }, []);

  useEffect(() => { loadMeta().catch((e) => setError(errMsg(e))); }, [loadMeta]);
  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, q: search })), 300);
    return () => clearTimeout(t);
  }, [search]);
  useEffect(() => {
    const close = () => setMenuId(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const setFilter = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const remove = async (emp) => {
    if (!window.confirm(`Delete ${emp.fullName}? This also removes their reviews, TNI matrix and course assignments.`)) return;
    try { await api.delete(`/employees/${emp._id}`); await Promise.all([loadList(), loadMeta()]); }
    catch (e) { setError(errMsg(e)); }
  };

  const exportCsv = async () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    const { data } = await api.get('/employees/export', { params, responseType: 'blob' });
    const url = URL.createObjectURL(data);
    const a = Object.assign(document.createElement('a'), { href: url, download: 'employees.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };

  const saved = async () => { setModal(null); await Promise.all([loadList(), loadMeta()]); };

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Employees</h1>
          <p className="text-xs text-slate-500">{stats.total} employees · {stats.departments} departments · {stats.managers} managers</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCsv} className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">
            <Download size={14} /> Export
          </button>
          <button onClick={() => setModal({})} className="flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-600">
            <Plus size={14} /> Add employee
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or ID…"
            className="w-60 rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-sm outline-none focus:border-brand-600" />
        </div>
        <select className={select} value={filters.department} onChange={setFilter('department')}>
          <option value="">Department</option>
          {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </select>
        <select className={select} value={filters.designation} onChange={setFilter('designation')}>
          <option value="">Designation</option>
          {stats.designations.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select className={select} value={filters.status} onChange={setFilter('status')}>
          <option value="">Status</option>
          {stats.statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        <span className="ml-auto text-xs text-slate-500">Showing {rows.length} of {total}</span>
      </div>

      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
              {['Employee ID', 'Name', 'Department', 'Designation', 'Manager', 'Status', 'Joined', 'Rating', ''].map((h) => (
                <th key={h} className="px-4 py-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                <td className="px-4 py-3 font-mono text-xs text-slate-500">{e.employeeId}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-brand">{e.initials}</span>
                    <div>
                      <div className="font-medium">{e.fullName}</div>
                      <div className="text-xs text-slate-400">{e.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">{e.department?.name || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{e.designation}</td>
                <td className="px-4 py-3 text-slate-600">{e.manager || '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                <td className="px-4 py-3 text-slate-600">{fmtDate(e.joiningDate)}</td>
                <td className="px-4 py-3 font-semibold">{e.rating.toFixed(1)}<span className="font-normal text-slate-400">/5</span></td>
                <td className="relative px-4 py-3 text-right" onClick={(ev) => ev.stopPropagation()}>
                  <button onClick={() => setMenuId(menuId === e._id ? null : e._id)} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Actions">
                    <MoreHorizontal size={16} />
                  </button>
                  {menuId === e._id && (
                    <div className="absolute right-4 top-10 z-10 w-32 rounded-lg border border-slate-200 bg-white py-1 text-left shadow-lg">
                      <button onClick={() => { setMenuId(null); setModal(e); }} className="flex w-full items-center gap-2 px-3 py-1.5 text-sm hover:bg-slate-50"><Pencil size={13} /> Edit</button>
                      <button onClick={() => { setMenuId(null); remove(e); }} className="flex w-full items-center gap-2 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"><Trash2 size={13} /> Delete</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400">No employees found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {modal && (
        <EmployeeModal employee={modal._id ? modal : null} departments={departments} onClose={() => setModal(null)} onSaved={saved} />
      )}
    </div>
  );
}
