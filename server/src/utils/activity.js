/** Fill a per-day series (UTC) so days with no applications appear as 0. */
export function buildActivitySeries(rows, days = 30, now = new Date()) {
  const counts = new Map(rows.map((r) => [r._id, r.count]));
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(end - i * 86400000).toISOString().slice(0, 10);
    series.push({ date, count: counts.get(date) || 0 });
  }
  return series;
}

export function activityStartDate(days = 30, now = new Date()) {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(end - (days - 1) * 86400000);
}
