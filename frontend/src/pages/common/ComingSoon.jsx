export default function ComingSoon({ title }) {
  return (
    <div>
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        This module is coming next.
      </div>
    </div>
  );
}
