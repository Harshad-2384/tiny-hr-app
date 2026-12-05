import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/client';
import { Card, ErrorBox } from '../../components/ui/common.jsx';

const color = (g) => (g === undefined ? 'bg-slate-50 text-slate-300' : g === 0 ? 'bg-emerald-100 text-emerald-800' : g === 1 ? 'bg-amber-100 text-amber-800' : g === 2 ? 'bg-orange-200 text-orange-900' : 'bg-red-300 text-red-900');

export default function GapHeatmap({ department, year }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setData(null);
    api.get('/tni/heatmap', { params: { department, year } }).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  }, [department, year]);

  return (
    <Card title="Gap Heatmap" subtitle="Competency gap (Required − HOD) per employee and topic">
      <ErrorBox msg={error} />
      {!data ? <p className="text-sm text-slate-500">Loading…</p> : !data.rows.length ? <p className="py-6 text-center text-xs text-slate-400">No TNI matrices for this department and year.</p> : (
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1 text-xs">
            <thead><tr><th className="text-left">Employee</th>{data.topics.map((t) => <th key={t} className="max-w-24 px-1 align-bottom font-medium text-slate-600"><div className="w-20 truncate" title={t}>{t}</div></th>)}</tr></thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.tniId}>
                  <td className="whitespace-nowrap pr-3 font-medium">{r.employee}</td>
                  {data.topics.map((t) => <td key={t} className={`h-8 w-20 rounded text-center font-semibold ${color(r.gaps[t])}`}>{r.gaps[t] ?? '–'}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex gap-3 text-[11px]">{[['0 No Gap', 'bg-emerald-100'], ['1 Monitor', 'bg-amber-100'], ['2 Training', 'bg-orange-200'], ['3+ Critical', 'bg-red-300']].map(([l, c]) => <span key={l} className="flex items-center gap-1"><i className={`h-3 w-3 rounded ${c}`} />{l}</span>)}</div>
    </Card>
  );
}
