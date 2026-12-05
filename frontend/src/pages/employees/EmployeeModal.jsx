import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import Modal from '../../components/ui/Modal.jsx';
import { inputDate } from '../../lib/format';

const input = 'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-blue-100';
const label = 'mb-1 block text-xs font-medium text-slate-600';

export default function EmployeeModal({ employee, departments, onClose, onSaved }) {
  const editing = Boolean(employee);
  const [form, setForm] = useState({
    fullName: employee?.fullName || '',
    designation: employee?.designation || '',
    manager: employee?.manager || '',
    department: employee?.department?._id || departments[0]?._id || '',
    status: employee?.status || 'Active',
    joiningDate: inputDate(employee?.joiningDate) || new Date().toISOString().slice(0, 10),
    contactNumber: employee?.contactNumber || '',
    dob: inputDate(employee?.dob),
    rating: employee?.rating ?? 4,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.designation.trim()) return setError('Full name and designation are required');
    // drop empty optional values so Mongoose doesn't try to cast ''
    const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
    payload.rating = Number(form.rating) || 0;
    setSaving(true);
    try {
      editing ? await api.put(`/employees/${employee._id}`, payload) : await api.post('/employees', payload);
      onSaved();
    } catch (err) {
      setError(errMsg(err));
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? 'Edit employee' : 'Add employee'} subtitle="Fields marked with * are required." onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className={label}>Full name *</label>
          <input autoFocus className={input} value={form.fullName} onChange={set('fullName')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Designation *</label>
            <input className={input} value={form.designation} onChange={set('designation')} />
          </div>
          <div>
            <label className={label}>Manager</label>
            <input className={input} value={form.manager} onChange={set('manager')} />
          </div>
          <div>
            <label className={label}>Department</label>
            <select className={input} value={form.department} onChange={set('department')}>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Status</label>
            <select className={input} value={form.status} onChange={set('status')}>
              {['Active', 'On Leave', 'Inactive'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={label}>Joining date</label>
            <input type="date" className={input} value={form.joiningDate} onChange={set('joiningDate')} />
          </div>
          <div>
            <label className={label}>Contact number</label>
            <input className={input} placeholder="+91 98xxxxxx00" value={form.contactNumber} onChange={set('contactNumber')} />
          </div>
          <div>
            <label className={label}>Date of birth</label>
            <input type="date" className={input} value={form.dob} onChange={set('dob')} />
          </div>
          <div>
            <label className={label}>Rating (0–5)</label>
            <input type="number" min="0" max="5" step="0.1" className={input} value={form.rating} onChange={set('rating')} />
          </div>
        </div>
        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="rounded-md border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50">Cancel</button>
          <button disabled={saving} className="rounded-md bg-brand px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
