import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import Modal from '../../components/ui/Modal.jsx';
import { ErrorBox, ghostBtn, inputCls, labelCls, primaryBtn } from '../../components/ui/common.jsx';

export default function DepartmentModal({ dept, employees, onClose, onSaved }) {
  const editing = Boolean(dept?._id);
  const [form, setForm] = useState({
    name: dept?.name || '', hod: dept?.hod?._id || '', budget: dept?.budget ?? 0, description: dept?.description || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Department name is required');
    const payload = { name: form.name.trim(), budget: Number(form.budget) || 0, description: form.description };
    if (form.hod) payload.hod = form.hod; else if (editing) payload.hod = null;
    setSaving(true);
    try {
      editing ? await api.put(`/departments/${dept._id}`, payload) : await api.post('/departments', payload);
      onSaved();
    } catch (err) { setError(errMsg(err)); setSaving(false); }
  };

  return (
    <Modal title={editing ? 'Edit Department' : 'Add Department'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorBox msg={error} />
        <div><label className={labelCls}>Department Name *</label><input autoFocus className={inputCls} value={form.name} onChange={set('name')} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>HOD</label>
            <select className={inputCls} value={form.hod} onChange={set('hod')}>
              <option value="">Select HOD</option>
              {employees.map((e) => <option key={e._id} value={e._id}>{e.fullName}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>Budget (₹)</label><input type="number" min="0" className={inputCls} value={form.budget} onChange={set('budget')} /></div>
        </div>
        <div><label className={labelCls}>Description</label><textarea rows={3} className={inputCls} value={form.description} onChange={set('description')} /></div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
          <button disabled={saving} className={primaryBtn}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
