import { useState } from 'react';
import api, { errMsg } from '../../api/client';
import Modal from '../../components/ui/Modal.jsx';
import { ErrorBox, ghostBtn, inputCls, labelCls, primaryBtn } from '../../components/ui/common.jsx';

export default function CourseModal({ course, onClose, onSaved }) {
  const editing = Boolean(course?._id);
  const [form, setForm] = useState({
    title: course?.title || '', category: course?.category || 'Safety', durationHours: course?.durationHours ?? 4,
    status: course?.status || 'Active', description: course?.description || '',
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Title is required');
    const payload = { ...form, durationHours: Number(form.durationHours) || 0 };
    try { editing ? await api.put(`/courses/${course._id}`, payload) : await api.post('/courses', payload); onSaved(); }
    catch (err) { setError(errMsg(err)); }
  };

  return (
    <Modal title={editing ? 'Edit course' : 'New course'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorBox msg={error} />
        <div><label className={labelCls}>Title</label><input autoFocus className={inputCls} value={form.title} onChange={set('title')} /></div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className={labelCls}>Category</label>
            <select className={inputCls} value={form.category} onChange={set('category')}>{['Safety', 'Quality', 'Production', 'Process'].map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className={labelCls}>Duration (hours)</label><input type="number" min="0" className={inputCls} value={form.durationHours} onChange={set('durationHours')} /></div>
          <div><label className={labelCls}>Status</label>
            <select className={inputCls} value={form.status} onChange={set('status')}>{['Active', 'Draft'].map((c) => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div><label className={labelCls}>Description</label><textarea rows={3} className={inputCls} value={form.description} onChange={set('description')} /></div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
          <button className={primaryBtn}>{editing ? 'Save changes' : 'Create course'}</button>
        </div>
      </form>
    </Modal>
  );
}
