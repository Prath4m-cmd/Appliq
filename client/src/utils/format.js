const dateFmt = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
const dateUtcFmt = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
const dateTimeFmt = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const shortUtcFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

const valid = (v) => v && !Number.isNaN(new Date(v).getTime());

// Applied dates are stored as UTC midnight, so display them in UTC to avoid off-by-one days.
export const formatAppliedDate = (v) => (valid(v) ? dateUtcFmt.format(new Date(v)) : '—');
export const formatShortUtc = (v) => (valid(v) ? shortUtcFmt.format(new Date(v)) : '');
export const formatDate = (v) => (valid(v) ? dateFmt.format(new Date(v)) : '—');
export const formatDateTime = (v) => (valid(v) ? dateTimeFmt.format(new Date(v)) : '—');
export const toDateInput = (v) => (valid(v) ? new Date(v).toISOString().slice(0, 10) : '');
export const todayInput = () => new Date().toISOString().slice(0, 10);

export function formatRelative(v) {
  if (!valid(v)) return '';
  const diff = Date.now() - new Date(v).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 30) return `${day}d ago`;
  return formatDate(v);
}

export const isHttpUrl = (v) => {
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
