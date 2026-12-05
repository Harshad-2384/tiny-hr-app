import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import { ErrorBox, ghostBtn, primaryBtn } from '../../components/ui/common.jsx';
import CourseModal from './CourseModal.jsx';
import ManageCourseModal from './ManageCourseModal.jsx';

export default function TrainingPage() {
  const [courses, setCourses] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // {type:'edit'|'manage', course?}
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { const { data } = await api.get('/courses', { params: q ? { q } : {} }); setCourses(data); setError(''); }
    catch (e) { setError(errMsg(e)); }
  }, [q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  useEffect(() => { api.get('/employees', { params: { limit: 500 } }).then((r) => setEmployees(r.data.data)).catch(() => {}); }, []);

  const remove = async (c) => {
    if (!window.confirm(`Delete ${c.title}?`)) return;
    try { await api.delete(`/courses/${c._id}`); load(); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Training Management</h1>
          <p className="text-xs text-slate-500">Certifications & safety protocols — proficiency feeds the review workflow.</p>
        </div>
        <button onClick={() => setModal({ type: 'edit' })} className={`${primaryBtn} flex items-center gap-1.5`}><Plus size={14} /> New course</button>
      </div>
      <div className="relative my-4 w-72">
        <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses..." className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-sm outline-none focus:border-brand-600" />
      </div>
      <ErrorBox msg={error} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((c) => (
          <div key={c._id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium">{c.category}</span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${c.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-orange-500 text-white'}`}>{c.status}</span>
            </div>
            <h3 className="mt-2 text-sm font-semibold">{c.title}</h3>
            <p className="mt-1 line-clamp-2 min-h-8 text-xs text-slate-500">{c.description}</p>
            <div className="mt-2 flex justify-between text-xs text-slate-500"><span>{c.durationHours}h · {c.code}</span><span>{c.assignedCount} assigned</span></div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-500"><span>Completion</span><span>{c.completion}%</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-200"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${c.completion}%` }} /></div>
            <div className="mt-3 flex items-center gap-2">
              <button onClick={() => setModal({ type: 'manage', course: c })} className={`${ghostBtn} !py-1 text-xs`}>Manage</button>
              <button onClick={() => setModal({ type: 'edit', course: c })} className="text-slate-500 hover:text-slate-800"><Pencil size={14} /></button>
              <button onClick={() => remove(c)} className="text-red-500"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {!courses.length && <p className="text-sm text-slate-500">No courses found.</p>}
      </div>
      {modal?.type === 'edit' && <CourseModal course={modal.course} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {modal?.type === 'manage' && <ManageCourseModal course={modal.course} employees={employees} onClose={() => setModal(null)} onChanged={load} />}
    </div>
  );
}
