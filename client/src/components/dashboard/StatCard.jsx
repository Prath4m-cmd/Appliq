import { Skeleton } from '../common/States.jsx';

export default function StatCard({ label, value, dot, loading, highlight = false }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'border-accent/40 bg-accent/10' : 'border-line bg-surface'}`}>
      <div className="flex items-center gap-2 text-[13px] text-muted">
        {dot && <span className={`size-2 rounded-full ${dot}`} />}
        {label}
      </div>
      {loading ? <Skeleton className="mt-2 h-8 w-12" /> : <p className="mt-1.5 text-2xl font-semibold tabular-nums tracking-tight text-ink">{value}</p>}
    </div>
  );
}
