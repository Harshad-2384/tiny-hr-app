import { useState } from 'react';
import { Trash2, UserPlus } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import Modal from '../../components/ui/Modal.jsx';
import { ErrorBox, StarRating, inputCls, primaryBtn } from '../../components/ui/common.jsx';

export default function ManageCourseModal({ course: initial, employees, onClose, onChanged }) {
  const [course, setCourse] = useState(initial);
  const [pick, setPick] = useState('');
  const [error, setError] = useState('');

  const run = async (fn) => {
    try { const { data } = await fn(); setCourse(data); setError(''); onChanged(); } catch (e) { setError(errMsg(e)); }
  };
  const assigned = new Set(course.assignments.map((a) => a.employee?._id));
  const available = employees.filter((e) => !assigned.has(e._id));
  const base = `/courses/${course._id}/assignments`;

  return (
    <Modal wide title={course.title} subtitle="Assign employees, track progress, and record proficiency ratings." onClose={onClose}>
      <ErrorBox msg={error} />
      <div className="mb-4 flex gap-2">
        <select className={inputCls} value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Select employee...</option>
          {available.map((e) => <option key={e._id} value={e._id}>{e.fullName} ({e.employeeId})</option>)}
        </select>
        <button disabled={!pick} onClick={() => { run(() => api.post(base, { employee: pick })); setPick(''); }} className={`${primaryBtn} flex shrink-0 items-center gap-1`}><UserPlus size={14} /> Assign</button>
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-500"><tr><th className="py-1">Employee</th><th>Progress</th><th>Proficiency</th><th /></tr></thead>
        <tbody>
          {course.assignments.map((a) => (
            <tr key={a.employee?._id} className="border-t border-slate-100">
              <td className="py-2 font-medium">{a.employee?.fullName}</td>
              <td>
                <div className="flex items-center gap-2">
                  <input type="range" min="0" max="100" step="10" value={a.progress}
                    onChange={(e) => setCourse({ ...course, assignments: course.assignments.map((x) => x === a ? { ...x, progress: +e.target.value } : x) })}
                    onMouseUp={(e) => run(() => api.patch(`${base}/${a.employee._id}`, { progress: +e.target.value }))}
                    onKeyUp={(e) => run(() => api.patch(`${base}/${a.employee._id}`, { progress: +e.target.value }))}
                    onTouchEnd={(e) => run(() => api.patch(`${base}/${a.employee._id}`, { progress: +e.target.value }))}
                    className="w-28 accent-blue-800" />
                  <span className="w-9 text-xs text-slate-500">{a.progress}%</span>
                </div>
              </td>
              <td><StarRating value={a.proficiency} onChange={(v) => run(() => api.patch(`${base}/${a.employee._id}`, { proficiency: v }))} /></td>
              <td className="text-right"><button onClick={() => run(() => api.delete(`${base}/${a.employee._id}`))} className="text-red-500"><Trash2 size={14} /></button></td>
            </tr>
          ))}
          {!course.assignments.length && <tr><td colSpan={4} className="py-6 text-center text-xs text-slate-400">No employees assigned yet.</td></tr>}
        </tbody>
      </table>
    </Modal>
  );
}
