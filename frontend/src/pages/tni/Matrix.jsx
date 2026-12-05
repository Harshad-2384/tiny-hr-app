import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import { Card, ErrorBox, ghostBtn } from '../../components/ui/common.jsx';

const num = 'w-14 rounded-md border border-slate-200 px-2 py-1 text-sm outline-none focus:border-brand-600';
export const gapOf = (i) => Math.max(0, i.required - i.hod);
export const gapLabel = (g) => (g === 0 ? '0 · No Gap' : g === 1 ? '1 · Monitor' : `${g} · Training Required`);
const gapCls = (g) => (g === 0 ? 'bg-emerald-50 text-emerald-700' : g === 1 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700');

const LEGEND = [
  [5, 'bg-emerald-500', 'Having Knowledge — no training required'],
  [4, 'bg-sky-500', 'Can Work Independently — no training required'],
  [3, 'bg-amber-400', 'Can work under supervision — no training required'],
  [2, 'bg-orange-500', 'Training Needed — not aware about the subject'],
  [1, 'bg-red-500', 'Training Needed — not aware about the subject'],
];

export function ProficiencyLegend() {
  return (
    <Card title="Proficiency Level Legend">
      <ul className="space-y-2">
        {LEGEND.map(([n, c, t]) => (
          <li key={n} className="flex items-start gap-2 text-xs">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold text-white ${c}`}>{n}</span>{t}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function Matrix({ tni, setTni }) {
  const [error, setError] = useState('');
  const base = `/tni/${tni._id}`;

  const local = (sid, iid, k, v) => setTni({ ...tni, sections: tni.sections.map((s) => (s._id !== sid ? s : { ...s, items: s.items.map((i) => (i._id === iid ? { ...i, [k]: v } : i)) })) });
  // save a field, then merge server-computed sections back in (keeps populated employee/department)
  const call = async (fn) => {
    try { const { data } = await fn(); setTni((t) => ({ ...t, sections: data.sections })); setError(''); } catch (e) { setError(errMsg(e)); }
  };
  const save = (iid, patch) => call(() => api.patch(`${base}/items/${iid}`, patch));
  const clamp = (v) => Math.min(5, Math.max(1, Number(v) || 1));

  const addItem = (sid) => call(() => api.post(`${base}/sections/${sid}/items`, { topic: 'New topic', required: 3, self: 1, hod: 1 }));
  const addSection = () => {
    const code = String.fromCharCode(65 + tni.sections.length);
    const title = window.prompt(`Title for section ${code}`);
    if (title) call(() => api.post(`${base}/sections`, { code, title }));
  };
  const del = (iid) => call(() => api.delete(`${base}/items/${iid}`));

  return (
    <div className="space-y-4">
      <ErrorBox msg={error} />
      {tni.sections.map((s) => {
        const need = s.items.filter((i) => gapOf(i) >= 2).length;
        return (
          <div key={s._id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between bg-brand px-4 py-2 text-sm font-semibold text-white">
              <span>{s.code} — {s.title}</span>
              <span className="rounded bg-white/20 px-2 py-0.5 text-[11px] font-medium">{need} training required</span>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500"><tr><th className="p-2 pl-4">#</th><th>Training Topic</th><th>Required (1-5)</th><th>Self (1-5)</th><th>HOD (1-5)</th><th>Gap</th><th>Training?</th><th className="pr-4 text-right">Actions</th></tr></thead>
              <tbody>
                {s.items.map((i, idx) => {
                  const g = gapOf(i);
                  return (
                    <tr key={i._id} className="border-t border-slate-100">
                      <td className="p-2 pl-4 text-slate-500">{idx + 1}</td>
                      <td className="pr-2"><input className="w-full rounded-md border border-slate-200 px-2 py-1 text-sm outline-none focus:border-brand-600" value={i.topic}
                        onChange={(e) => local(s._id, i._id, 'topic', e.target.value)} onBlur={(e) => e.target.value.trim() && save(i._id, { topic: e.target.value.trim() })} /></td>
                      {['required', 'self', 'hod'].map((k) => (
                        <td key={k}><input type="number" min="1" max="5" className={num} value={i[k]}
                          onChange={(e) => local(s._id, i._id, k, e.target.value === '' ? '' : clamp(e.target.value))} onBlur={(e) => save(i._id, { [k]: clamp(e.target.value) })} /></td>
                      ))}
                      <td><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${gapCls(g)}`}>{gapLabel(g)}</span></td>
                      <td><span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${g >= 2 ? 'bg-orange-500' : 'bg-emerald-600'}`}>{g >= 2 ? 'Yes' : 'No'}</span></td>
                      <td className="pr-4 text-right">
                        <label className="mr-2 text-xs text-slate-500"><input type="checkbox" className="mr-1" checked={!!i.inPlan} onChange={(e) => save(i._id, { inPlan: e.target.checked })} />In Plan</label>
                        <button onClick={() => del(i._id)} className="align-middle text-red-500"><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="border-t border-slate-100 p-2 pl-4"><button onClick={() => addItem(s._id)} className="flex items-center gap-1 text-xs font-medium text-brand-600"><Plus size={12} /> Add topic</button></div>
          </div>
        );
      })}
      <button onClick={addSection} className={`${ghostBtn} flex items-center gap-1`}><Plus size={14} /> Add section</button>
    </div>
  );
}
