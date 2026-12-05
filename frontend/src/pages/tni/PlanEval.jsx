import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../../api/client';
import { Card, ErrorBox, inputCls } from '../../components/ui/common.jsx';
import { inputDate } from '../../lib/format';

const small = 'rounded-md border border-slate-200 bg-white px-2 py-1 text-sm outline-none focus:border-brand-600';

export function TrainingPlanTab({ tniId, courses }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api.get(`/tni/${tniId}/plan`).then((r) => setRows(r.data)).catch((e) => setError(errMsg(e))), [tniId]);
  useEffect(() => { load(); }, [load]);
  const save = (itemId, patch) => api.patch(`/tni/${tniId}/items/${itemId}`, patch).then(load).catch((e) => setError(errMsg(e)));

  if (!rows) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <Card title="Training Plan" subtitle="Topics flagged In Plan or requiring training (gap ≥ 2)">
      <ErrorBox msg={error} />
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-500"><tr><th className="py-2">Sec</th><th>Topic</th><th>Gap</th><th>Course</th><th>Planned date</th><th>Status</th><th>In plan</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.itemId} className="border-t border-slate-100">
              <td className="py-2">{r.section}</td><td className="font-medium">{r.topic}</td><td className="text-xs">{r.gapLabel}</td>
              <td><select className={small} value={r.course?._id || ''} onChange={(e) => save(r.itemId, { course: e.target.value || null })}>
                <option value="">— select —</option>{courses.map((c) => <option key={c._id} value={c._id}>{c.code} · {c.title}</option>)}</select></td>
              <td><input type="date" className={small} defaultValue={inputDate(r.plannedDate)} onBlur={(e) => e.target.value !== inputDate(r.plannedDate) && save(r.itemId, { plannedDate: e.target.value || null })} /></td>
              <td><select className={small} value={r.planStatus} onChange={(e) => save(r.itemId, { planStatus: e.target.value })}>{['Planned', 'In Progress', 'Completed'].map((s) => <option key={s}>{s}</option>)}</select></td>
              <td><input type="checkbox" checked={r.inPlan} onChange={(e) => save(r.itemId, { inPlan: e.target.checked })} /></td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-400">No topics need training yet.</td></tr>}
        </tbody>
      </table>
    </Card>
  );
}

export function EvaluationTab({ tniId }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api.get(`/tni/${tniId}/evaluation`).then((r) => setRows(r.data)).catch((e) => setError(errMsg(e))), [tniId]);
  useEffect(() => { load(); }, [load]);
  const upd = (id, k, v) => setRows((rs) => rs.map((r) => (r.itemId === id ? { ...r, [k]: v } : r)));
  const save = (r) => api.patch(`/tni/${tniId}/items/${r.itemId}`, {
    evaluation: { preScore: Number(r.preScore) || 0, postScore: Number(r.postScore) || 0, remarks: r.remarks || '', evaluatedOn: new Date() },
  }).then(load).catch((e) => setError(errMsg(e)));

  if (!rows) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <Card title="Post-training Evaluation" subtitle="Scores for topics marked In Plan (1–5). Values save when you leave a field.">
      <ErrorBox msg={error} />
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-500"><tr><th className="py-2">Sec</th><th>Topic</th><th>HOD</th><th>Plan status</th><th>Pre</th><th>Post</th><th>Improvement</th><th>Remarks</th></tr></thead>
        <tbody>
          {rows.map((r) => {
            const imp = (Number(r.postScore) || 0) - (Number(r.preScore) || 0);
            return (
              <tr key={r.itemId} className="border-t border-slate-100">
                <td className="py-2">{r.section}</td><td className="font-medium">{r.topic}</td><td>{r.hod}</td><td className="text-xs">{r.planStatus}</td>
                {['preScore', 'postScore'].map((k) => (
                  <td key={k}><input type="number" min="0" max="5" className={`${small} w-14`} value={r[k] ?? ''} onChange={(e) => upd(r.itemId, k, e.target.value)} onBlur={() => save(r)} /></td>
                ))}
                <td className={imp > 0 ? 'font-semibold text-emerald-600' : 'text-slate-500'}>{imp > 0 ? `+${imp}` : imp}</td>
                <td><input className={`${inputCls} min-w-40`} value={r.remarks ?? ''} onChange={(e) => upd(r.itemId, 'remarks', e.target.value)} onBlur={() => save(r)} /></td>
              </tr>
            );
          })}
          {!rows.length && <tr><td colSpan={8} className="py-8 text-center text-xs text-slate-400">Mark topics “In Plan” in the Competency Matrix to evaluate them here.</td></tr>}
        </tbody>
      </table>
    </Card>
  );
}
