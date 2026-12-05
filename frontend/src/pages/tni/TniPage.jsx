import { useCallback, useEffect, useState } from 'react';
import { Grid3x3, Table2 } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import { ErrorBox, Tabs, inputCls } from '../../components/ui/common.jsx';
import Matrix, { ProficiencyLegend } from './Matrix.jsx';
import { EvaluationTab, TrainingPlanTab } from './PlanEval.jsx';
import GapHeatmap from './GapHeatmap.jsx';

const YEARS = [2024, 2025, 2026, 2027];
const STATUS_CLS = { Draft: 'bg-orange-500', Submitted: 'bg-sky-600', Approved: 'bg-emerald-600' };

export default function TniPage() {
  const [tab, setTab] = useState('Competency Matrix');
  const [view, setView] = useState('Matrix');
  const [depts, setDepts] = useState([]);
  const [emps, setEmps] = useState([]);
  const [courses, setCourses] = useState([]);
  const [dept, setDept] = useState('');
  const [emp, setEmp] = useState('');
  const [year, setYear] = useState(2026);
  const [tni, setTni] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/departments').then((r) => { setDepts(r.data); setDept(r.data[0]?._id || ''); }).catch((e) => setError(errMsg(e)));
    api.get('/courses').then((r) => setCourses(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    if (!dept) return;
    api.get('/employees', { params: { department: dept, limit: 500 } }).then((r) => { setEmps(r.data.data); setEmp(r.data.data[0]?._id || ''); }).catch((e) => setError(errMsg(e)));
  }, [dept]);
  useEffect(() => {
    if (!emp) { setTni(null); return; }
    setTni(null);
    api.get('/tni', { params: { employee: emp, year } }).then((r) => { setTni(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  }, [emp, year]);

  const setStatus = useCallback(async (matrixStatus) => {
    try { const { data } = await api.patch(`/tni/${tni._id}`, { matrixStatus }); setTni((t) => ({ ...t, matrixStatus: data.matrixStatus })); }
    catch (e) { setError(errMsg(e)); }
  }, [tni]);

  const e = tni?.employee;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">TNI & Competency Mapping</h1>
        <p className="text-xs text-slate-500">Competency matrix, training plan & post-training evaluation.</p>
      </div>
      <Tabs tabs={['Competency Matrix', 'Training Plan', 'Evaluation']} value={tab} onChange={setTab} />
      <ErrorBox msg={error} />

      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex gap-4">
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Department</label>
            <select className={`${inputCls} w-44`} value={dept} onChange={(x) => setDept(x.target.value)}>{depts.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Employee</label>
            <select className={`${inputCls} w-44`} value={emp} onChange={(x) => setEmp(x.target.value)}>{emps.map((m) => <option key={m._id} value={m._id}>{m.fullName}</option>)}</select></div>
          <div><label className="mb-1 block text-xs font-medium text-slate-600">Year</label>
            <select className={`${inputCls} w-28`} value={year} onChange={(x) => setYear(+x.target.value)}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></div>
        </div>
        {tab === 'Competency Matrix' && (
          <div className="flex gap-2">
            {[['Matrix', Table2], ['Gap Heatmap', Grid3x3]].map(([v, Icon]) => (
              <button key={v} onClick={() => setView(v)} className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm ${view === v ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white'}`}><Icon size={14} /> {v}</button>
            ))}
          </div>
        )}
      </div>

      {tab === 'Competency Matrix' && view === 'Gap Heatmap' && <GapHeatmap department={dept} year={year} />}

      {tni && !(tab === 'Competency Matrix' && view === 'Gap Heatmap') && (
        <>
          {tab === 'Competency Matrix' && (
            <>
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm md:grid-cols-5">
                <div><p className="text-[10px] uppercase text-slate-500">Employee</p><b>{e?.fullName}</b></div>
                <div><p className="text-[10px] uppercase text-slate-500">Designation</p><b>{e?.designation}</b></div>
                <div><p className="text-[10px] uppercase text-slate-500">Education</p><span>{e?.education || '—'}</span></div>
                <div><p className="text-[10px] uppercase text-slate-500">Total experience</p><span>{e?.totalExperience || '—'}</span></div>
                <div><p className="text-[10px] uppercase text-slate-500">Matrix status</p>
                  <select value={tni.matrixStatus} onChange={(x) => setStatus(x.target.value)} className={`rounded-full px-2 py-0.5 text-xs font-semibold text-white outline-none ${STATUS_CLS[tni.matrixStatus]}`}>
                    {['Draft', 'Submitted', 'Approved'].map((s) => <option key={s} className="text-black">{s}</option>)}</select></div>
              </div>
              <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
                <Matrix tni={tni} setTni={setTni} />
                <div><ProficiencyLegend /></div>
              </div>
            </>
          )}
          {tab === 'Training Plan' && <TrainingPlanTab tniId={tni._id} courses={courses} />}
          {tab === 'Evaluation' && <EvaluationTab tniId={tni._id} />}
        </>
      )}
      {!tni && emp && tab !== 'Competency Matrix' && <p className="text-sm text-slate-500">Loading…</p>}
    </div>
  );
}
