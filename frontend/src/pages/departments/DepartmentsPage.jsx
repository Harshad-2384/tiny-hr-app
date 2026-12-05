import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import { ErrorBox, Tabs, primaryBtn } from '../../components/ui/common.jsx';
import { lakhs } from '../../lib/format';
import DepartmentModal from './DepartmentModal.jsx';
import DepartmentDashboard from './DepartmentDashboard.jsx';

export default function DepartmentsPage() {
  const [tab, setTab] = useState('Department List');
  const [depts, setDepts] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, e] = await Promise.all([api.get('/departments'), api.get('/employees', { params: { limit: 500 } })]);
      setDepts(d.data); setEmployees(e.data.data); setError('');
    } catch (e) { setError(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const remove = async (d) => {
    if (!window.confirm(`Delete ${d.name}?`)) return;
    try { await api.delete(`/departments/${d._id}`); load(); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold">Departments</h1>
      <p className="mb-3 text-xs text-slate-500">Master data, budgets, KPIs and HOD ratings.</p>
      <Tabs tabs={['Department List', 'Department Dashboard']} value={tab} onChange={setTab} />
      <div className="mt-4"><ErrorBox msg={error} /></div>
      {depts && tab === 'Department List' && (
        <>
          <div className="mb-3 flex justify-end"><button onClick={() => setModal({})} className={`${primaryBtn} flex items-center gap-1.5`}><Plus size={14} /> Add Department</button></div>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500"><tr><th className="p-3">ID</th><th>Name</th><th>HOD</th><th>Employees</th><th>Budget</th><th /></tr></thead>
              <tbody>
                {depts.map((d) => (
                  <tr key={d._id} className="border-t border-slate-100">
                    <td className="p-3 font-mono text-xs">{d.deptId}</td>
                    <td className="font-medium">{d.name}</td>
                    <td>{d.hod?.fullName || '—'}</td>
                    <td>{d.employeeCount}</td>
                    <td>{lakhs(d.budget)}</td>
                    <td className="pr-3 text-right">
                      <button onClick={() => setModal(d)} className="mr-2 text-slate-500 hover:text-slate-800"><Pencil size={14} /></button>
                      <button onClick={() => remove(d)} className="text-red-500"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {depts?.length > 0 && tab === 'Department Dashboard' && <DepartmentDashboard departments={depts} />}
      {modal && <DepartmentModal dept={modal} employees={employees} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
    </div>
  );
}
