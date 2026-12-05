import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../../api/client';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { Card, COLORS, ErrorBox, KpiCard, ProgressBar, ghostBtn, primaryBtn } from '../../components/ui/common.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { inputCls, labelCls } from '../../components/ui/common.jsx';
import { fmtDate, inr, lakhs } from '../../lib/format';

const ago = (d) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 60000));
  return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};
const initials = (n = '') => n.split(' ').map((w) => w[0]).slice(0, 2).join('');

export default function AdminDashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [cycleModal, setCycleModal] = useState(false);
  const [cycle, setCycle] = useState({ name: '', days: 30 });

  const load = () => api.get('/dashboard').then((r) => { setD(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const exportReport = async () => {
    const { data } = await api.get('/dashboard/export', { responseType: 'blob' });
    const url = URL.createObjectURL(data);
    Object.assign(document.createElement('a'), { href: url, download: 'review-report.csv' }).click();
    URL.revokeObjectURL(url);
  };
  const startCycle = async (e) => {
    e.preventDefault();
    try { await api.post('/dashboard/cycles', { name: cycle.name, days: Number(cycle.days) }); setCycleModal(false); load(); }
    catch (err) { setError(errMsg(err)); }
  };

  if (!d) return <div>{error ? <ErrorBox msg={error} /> : <p className="text-sm text-slate-500">Loading…</p>}</div>;
  const o = d.departmentOverview;
  const total = d.ratingDistribution.reduce((t, x) => t + x.count, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Admin Dashboard</h1>
          <p className="text-xs text-slate-500">{d.cycle ? `${d.cycle.name} review cycle · ${d.cycle.daysRemaining} days remaining · cycle owner: ${d.cycle.ownerName}` : 'No active cycle'}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportReport} className={ghostBtn}>Export report</button>
          <button onClick={() => setCycleModal(true)} className="rounded-md bg-orange-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-orange-600">Start new cycle</button>
        </div>
      </div>
      <ErrorBox msg={error} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard label="Total employees" value={d.kpis.totalEmployees} />
        <KpiCard label="Active reviews" value={d.kpis.activeReviews} />
        <KpiCard label="Pending approvals" value={d.kpis.pendingApprovals} />
        <KpiCard label="Completed reviews" value={d.kpis.completedReviews} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Department review activity" subtitle="Reviews completed and avg rating per department" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={d.departmentActivity}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="department" fontSize={10} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip />
              <Bar dataKey="completed" name="Completed" fill="#17409a" /><Bar dataKey="avgRating" name="Avg rating" fill="#f97316" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Rating distribution" subtitle="All employees, current cycle">
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={d.ratingDistribution} dataKey="count" nameKey="label" innerRadius={50} outerRadius={80}>
                {d.ratingDistribution.map((_, i) => <Cell key={i} fill={COLORS[(i + 1) % COLORS.length]} />)}
              </Pie><Tooltip /><Legend formatter={(v, e) => `${v} (${e.payload.count})`} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
          <p className="text-center text-[11px] text-slate-400">{total} rated employees</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Performance trend" subtitle="Average rating vs target" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={d.performanceTrend}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="month" fontSize={11} /><YAxis domain={[2, 5]} fontSize={11} /><Tooltip />
              <Line type="monotone" dataKey="avgRating" name="Avg rating" stroke="#f97316" strokeWidth={2} dot={false} />
              <Line dataKey="target" name="Target" stroke="#17409a" strokeDasharray="4 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Recent activity" subtitle="Last 24 hours">
          <ul className="divide-y divide-slate-100">
            {d.recentActivity.map((a, i) => (
              <li key={i} className="flex items-center gap-2 py-2 text-sm">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold">{initials(a.employee)}</span>
                <div className="flex-1"><p className="text-xs">{a.message}</p><StatusBadge status={a.status} /></div>
                <span className="text-[10px] text-slate-400">{ago(a.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Pending approvals" subtitle="Reviews awaiting action">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500"><tr><th className="py-2">Review</th><th>Employee</th><th>Department</th><th>Status</th><th>Progress</th><th>Due</th></tr></thead>
          <tbody>
            {d.pendingApprovals.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="py-2 font-medium text-brand-600">{r.reviewId}</td><td>{r.employee}</td><td className="text-slate-600">{r.department}</td>
                <td><StatusBadge status={r.status} /></td><td><ProgressBar value={r.progress} /></td><td className="text-slate-600">{fmtDate(r.dueDate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div>
        <h2 className="text-base font-semibold">Department Overview</h2>
        <p className="mb-3 text-xs text-slate-500">Headcount, salary & package distribution across departments.</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <KpiCard label="Total departments" value={o.totals.totalDepartments} />
          <KpiCard label="Total headcount" value={o.totals.totalHeadcount} />
          <KpiCard label="Monthly payout" value={inr(o.totals.monthlyPayout)} />
          <KpiCard label="Average CTC" value={lakhs(o.totals.averageCtc)} />
          <KpiCard label="Highest CTC dept" value={<span className="text-base">{o.totals.highestCtcDept}</span>} />
          <KpiCard label="Largest dept" value={<span className="text-base">{o.totals.largestDept}</span>} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Headcount & Avg CTC by Department">
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={o.headcountAndAvgCtc}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="department" fontSize={9} />
              <YAxis yAxisId="l" fontSize={11} /><YAxis yAxisId="r" orientation="right" fontSize={11} tickFormatter={lakhs} /><Tooltip /><Legend />
              <Bar yAxisId="l" dataKey="headcount" name="Headcount" fill="#17409a" />
              <Line yAxisId="r" dataKey="avgCtc" name="Avg CTC (₹)" stroke="#f97316" type="monotone" />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Salary Distribution by Department">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={o.salaryDistribution} dataKey="salaryCost" nameKey="department" innerRadius={50} outerRadius={85}>
                {o.salaryDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie><Tooltip formatter={(v) => inr(v)} /><Legend wrapperStyle={{ fontSize: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Package Band Distribution">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={o.packageBands}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="band" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip />
              <Bar dataKey="count" fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Top 5 Departments by Salary Cost">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={o.topDepartmentsBySalary} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" fontSize={11} tickFormatter={inr} /><YAxis type="category" dataKey="department" fontSize={10} width={90} /><Tooltip formatter={(v) => inr(v)} />
              <Bar dataKey="salaryCost" fill="#17409a" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {cycleModal && (
        <Modal title="Start new cycle" subtitle="This becomes the active review cycle." onClose={() => setCycleModal(false)}>
          <form onSubmit={startCycle} className="space-y-3">
            <div><label className={labelCls}>Cycle name *</label><input required autoFocus placeholder="Q4 2026" className={inputCls} value={cycle.name} onChange={(e) => setCycle({ ...cycle, name: e.target.value })} /></div>
            <div><label className={labelCls}>Duration (days)</label><input type="number" min="1" className={inputCls} value={cycle.days} onChange={(e) => setCycle({ ...cycle, days: e.target.value })} /></div>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setCycleModal(false)} className={ghostBtn}>Cancel</button><button className={primaryBtn}>Start</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
