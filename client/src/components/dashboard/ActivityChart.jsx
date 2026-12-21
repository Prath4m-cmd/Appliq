import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatShortUtc } from '../../utils/format.js';

export default function ActivityChart({ data }) {
  return (
    <div className="h-56 px-3 pb-3 pt-5" role="img" aria-label="Applications submitted per day over the last 30 days">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 0, right: 8, left: -22, bottom: 0 }}>
          <CartesianGrid stroke="#262a33" vertical={false} />
          <XAxis dataKey="date" tickFormatter={formatShortUtc} tick={{ fill: '#6a7183', fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} />
          <YAxis allowDecimals={false} tick={{ fill: '#6a7183', fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: 'rgba(123,124,243,0.08)' }} labelFormatter={formatShortUtc} formatter={(v) => [v, 'Applications']} contentStyle={{ background: '#1b1e25', border: '1px solid #363b49', borderRadius: 8, fontSize: 13 }} labelStyle={{ color: '#9097a8' }} itemStyle={{ color: '#e9eaf0' }} />
          <Bar dataKey="count" fill="#7b7cf3" radius={[3, 3, 0, 0]} maxBarSize={16} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
