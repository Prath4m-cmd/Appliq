export const STATUSES = ['Applied', 'Under Review', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
export const PIPELINE_STATUSES = STATUSES.slice(0, 6);
export const EMPLOYMENT_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract', 'Other'];
export const TERMINAL_STATUSES = ['Rejected', 'Withdrawn'];

// Full class strings so Tailwind can detect them.
export const STATUS_STYLES = {
  Applied: { badge: 'bg-sky-400/10 text-sky-300 ring-sky-400/25', dot: 'bg-sky-400', hex: '#38bdf8' },
  'Under Review': { badge: 'bg-amber-400/10 text-amber-300 ring-amber-400/25', dot: 'bg-amber-400', hex: '#fbbf24' },
  Assessment: { badge: 'bg-teal-400/10 text-teal-300 ring-teal-400/25', dot: 'bg-teal-400', hex: '#2dd4bf' },
  Interview: { badge: 'bg-violet-400/10 text-violet-300 ring-violet-400/25', dot: 'bg-violet-400', hex: '#a78bfa' },
  Offer: { badge: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/25', dot: 'bg-emerald-400', hex: '#34d399' },
  Rejected: { badge: 'bg-rose-400/10 text-rose-300 ring-rose-400/25', dot: 'bg-rose-400', hex: '#fb7185' },
  Withdrawn: { badge: 'bg-zinc-400/10 text-zinc-300 ring-zinc-400/25', dot: 'bg-zinc-400', hex: '#a1a1aa' },
};
