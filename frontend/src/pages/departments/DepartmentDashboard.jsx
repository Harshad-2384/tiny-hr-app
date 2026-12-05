import { useCallback, useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../../api/client';
import { Card, COLORS, ErrorBox, KpiCard, inputCls, primaryBtn } from '../../components/ui/common.jsx';
import { lakhs } from '../../lib/format';

const cell = 'rounded-md border border-slate-200 px-2 py-1 text-sm outline-none focus:border-brand-600 w-full';

export default function DepartmentDashboard({ departments }) {
  const [deptId, setDeptId] = useState(departments[0]?._id || '');
  const [data, setData] = useState(null);
  const [kpis, setKpis] = useState([]);
  const [criteria, setCriteria] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = useCallback(async () => {
    if (!deptId) return;
    try {
      const { data } = await api.get(`/departments/${deptId}/dashboard`);
      setData(data);
      setKpis(data.departmentKpis.map(({ _id, name, target, actual, unit, weight }) => ({ _id, name, target, actual, unit, weight })));
      setCriteria(data.hodRating.criteria.map(({ _id, criteria, max, weight, actual }) => ({ _id, criteria, max, weight, actual })));
    } catch (e) { setMsg({ type: 'err', text: errMsg(e) }); }
  }, [deptId]);
  useEffect(() => { load(); }, [load]);

  const upd = (setter) => (i, k, v) => setter((arr) => arr.map((r, idx) => (idx === i ? { ...r, [k]: v } : r)));
  const updKpi = upd(setKpis), updCrit = upd(setCriteria);
  const num = (v) => (v === '' ? '' : Number(v));

  const liveScore = criteria.reduce((t, c) => t + (Number(c.max) ? (Number(c.actual) / Number(c.max)) * Number(c.weight) : 0), 0);

  const save = async () => {
    try {
      const clean = (arr) => arr.map(({ _id, ...r }) => r);
      await api.put(`/departments/${deptId}/config`, { kpis: clean(kpis), hodRatingCriteria: clean(criteria) });
      setMsg({ type: 'ok', text: 'KPI configuration saved' });
      load();
    } catch (e) { setMsg({ type: 'err', text: errMsg(e) }); }
  };

  const c = data?.kpiCards;
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-end justify-between">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Select Department</label>
            <select className={`${inputCls} w-56`} value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
          <p className="text-xs text-slate-500">HOD: <b className="text-slate-800">{data?.department.hod || '—'}</b></p>
        </div>
      </Card>
      {msg.text && (msg.type === 'err' ? <ErrorBox msg={msg.text} /> : <div className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{msg.text}</div>)}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Total employees" value={c.totalEmployees} />
            <KpiCard label="Total salary cost" value={lakhs(c.totalSalaryCost)} />
            <KpiCard label="Budget utilized" value={`${c.budgetUtilized}%`} />
            <KpiCard label="Open positions" value={c.openPositions} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Salary vs Sales vs Budget">
              <ResponsiveContainer width="100%" height={240}>
                <ComposedChart data={data.salaryVsSalesVsBudget}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend />
                  <Bar dataKey="salary" fill="#17409a" name="Salary" /><Bar dataKey="sales" fill="#f97316" name="Sales" />
                  <Line dataKey="budget" stroke="#10b981" dot={false} name="Budget" />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Designation-wise Avg CTC">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.designationAvgCtc}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="designation" fontSize={10} /><YAxis fontSize={11} /><Tooltip formatter={(v) => lakhs(v)} />
                  <Bar dataKey="avgCtc" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Designation Headcount">
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={data.designationHeadcount} dataKey="count" nameKey="designation" innerRadius={50} outerRadius={85}>
                    {data.designationHeadcount.map((_, i) => <Cell key={i} fill={COLORS[(i + 1) % COLORS.length]} />)}
                  </Pie><Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>
            <Card title="Unit-wise Distribution">
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={data.unitDistribution}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="unit" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip />
                  <Bar dataKey="count" fill="#6366f1" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
          <Card title="Performance Band Distribution">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.performanceBands}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="band" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip />
                <Bar dataKey="employees">{data.performanceBands.map((_, i) => <Cell key={i} fill={['#10b981', '#3b82f6', '#f97316'][i]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Department KPIs" right={
              <button onClick={() => setKpis([...kpis, { name: '', target: 0, actual: 0, unit: '%', weight: 0 }])} className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs"><Plus size={12} /> Add KPI</button>}>
              <table className="w-full text-xs">
                <thead className="text-left text-slate-500"><tr><th>Name</th><th>Target</th><th>Actual</th><th>Unit</th><th>Achv %</th><th>Wt %</th><th /></tr></thead>
                <tbody>
                  {kpis.map((k, i) => (
                    <tr key={i}>
                      <td className="pr-1 pt-1"><input className={cell} value={k.name} onChange={(e) => updKpi(i, 'name', e.target.value)} /></td>
                      <td className="pr-1 pt-1 w-16"><input type="number" className={cell} value={k.target} onChange={(e) => updKpi(i, 'target', num(e.target.value))} /></td>
                      <td className="pr-1 pt-1 w-16"><input type="number" className={cell} value={k.actual} onChange={(e) => updKpi(i, 'actual', num(e.target.value))} /></td>
                      <td className="pr-1 pt-1 w-12"><input className={cell} value={k.unit} onChange={(e) => updKpi(i, 'unit', e.target.value)} /></td>
                      <td className="px-1 pt-1">{k.target ? Math.round((k.actual / k.target) * 100) : 0}%</td>
                      <td className="pr-1 pt-1 w-14"><input type="number" className={cell} value={k.weight} onChange={(e) => updKpi(i, 'weight', num(e.target.value))} /></td>
                      <td className="pt-1"><button onClick={() => setKpis(kpis.filter((_, x) => x !== i))} className="text-red-500"><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card title="HOD Rating Criteria" subtitle={`Score: ${liveScore.toFixed(1)} / 100`} right={
              <button onClick={() => setCriteria([...criteria, { criteria: '', max: 10, weight: 0, actual: 0 }])} className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs"><Plus size={12} /> Add</button>}>
              <table className="w-full text-xs">
                <thead className="text-left text-slate-500"><tr><th>Criteria</th><th>Max</th><th>Weight</th><th>Actual</th><th /></tr></thead>
                <tbody>
                  {criteria.map((k, i) => (
                    <tr key={i}>
                      <td className="pr-1 pt-1"><input className={cell} value={k.criteria} onChange={(e) => updCrit(i, 'criteria', e.target.value)} /></td>
                      <td className="pr-1 pt-1 w-14"><input type="number" className={cell} value={k.max} onChange={(e) => updCrit(i, 'max', num(e.target.value))} /></td>
                      <td className="pr-1 pt-1 w-16"><input type="number" className={cell} value={k.weight} onChange={(e) => updCrit(i, 'weight', num(e.target.value))} /></td>
                      <td className="pr-1 pt-1 w-14"><input type="number" className={cell} value={k.actual} onChange={(e) => updCrit(i, 'actual', num(e.target.value))} /></td>
                      <td className="pt-1"><button onClick={() => setCriteria(criteria.filter((_, x) => x !== i))} className="text-red-500"><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
          <div className="flex justify-end"><button onClick={save} className={`${primaryBtn} flex items-center gap-1.5`}><Save size={14} /> Save KPI Configuration</button></div>
        </>
      )}
    </div>
  );
}
