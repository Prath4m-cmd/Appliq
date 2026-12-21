import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS_STYLES } from '../../utils/constants.js';

export default function StatusChart({ data, total }) {
  const nonZero = data.filter((d) => d.count > 0);
  return (
    <div className="flex flex-col items-center gap-5 px-5 py-5 sm:flex-row">
      <div className="relative size-44 shrink-0" role="img" aria-label={`Status distribution of ${total} applications`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={nonZero} dataKey="count" nameKey="status" innerRadius={54} outerRadius={80} paddingAngle={nonZero.length > 1 ? 2 : 0} stroke="none">
              {nonZero.map((d) => <Cell key={d.status} fill={STATUS_STYLES[d.status].hex} />)}
            </Pie>
            <Tooltip contentStyle={{ background: '#1b1e25', border: '1px solid #363b49', borderRadius: 8, fontSize: 13 }} itemStyle={{ color: '#e9eaf0' }} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-ink">{total}</span>
          <span className="text-xs text-muted">total</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-1">
        {data.map((d) => (
          <li key={d.status} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted"><span className={`size-2 rounded-full ${STATUS_STYLES[d.status].dot}`} />{d.status}</span>
            <span className="tabular-nums text-ink">{d.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
