import { Star } from 'lucide-react';

export const inputCls = 'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-blue-100';
export const labelCls = 'mb-1 block text-xs font-medium text-slate-600';
export const primaryBtn = 'rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60';
export const ghostBtn = 'rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm hover:bg-slate-50';
export const COLORS = ['#17409a', '#f97316', '#10b981', '#8b5cf6', '#ec4899', '#f59e0b', '#0ea5e9'];

export function Card({ title, subtitle, right, children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h3 className="text-sm font-semibold">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function KpiCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-emerald-600">{hint}</p>}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-sm">
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)}
          className={`rounded-md px-3 py-1 ${value === t ? 'bg-white font-medium shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{t}</button>
      ))}
    </div>
  );
}

export function ProgressBar({ value }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 rounded-full bg-slate-200"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${value}%` }} /></div>
      <span className="text-xs text-slate-500">{value}%</span>
    </div>
  );
}

export function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onChange?.(value === n ? 0 : n)}>
          <Star size={15} className={n <= value ? 'fill-orange-500 text-orange-500' : 'text-slate-300'} />
        </button>
      ))}
    </div>
  );
}

export function ErrorBox({ msg }) {
  return msg ? <div className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</div> : null;
}
