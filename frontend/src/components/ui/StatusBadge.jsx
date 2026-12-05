const STYLES = {
  Active: 'bg-emerald-50 text-emerald-700',
  Approved: 'bg-emerald-50 text-emerald-700',
  'On Leave': 'bg-amber-50 text-amber-700',
  Draft: 'bg-amber-50 text-amber-700',
  Inactive: 'bg-slate-100 text-slate-600',
  Submitted: 'bg-sky-50 text-sky-700',
  'Under Review': 'bg-orange-50 text-orange-700',
  'Rework Requested': 'bg-red-50 text-red-700',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${STYLES[status] || 'bg-slate-100 text-slate-600'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
