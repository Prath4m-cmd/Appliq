import { TERMINAL_STATUSES } from './constants.js';

/**
 * Status transition rules.
 * - Same status is a no-op (not a transition).
 * - Active statuses may move to any other status (people skip stages, or correct mistakes).
 * - Rejected / Withdrawn are final: they can only be reopened as "Applied".
 */
export function checkTransition(from, to) {
  if (from === to) return { ok: false, reason: 'unchanged' };
  if (TERMINAL_STATUSES.includes(from) && to !== 'Applied') {
    return { ok: false, reason: `A ${from} application can only be reopened as Applied.` };
  }
  return { ok: true };
}

const TRACKED = {
  company: 'company',
  role: 'role',
  location: 'location',
  employmentType: 'employment type',
  appliedDate: 'applied date',
  jobUrl: 'job URL',
  jobDescription: 'job description',
  notes: 'notes',
};

const same = (a, b) => {
  if (a instanceof Date || b instanceof Date) return new Date(a ?? 0).getTime() === new Date(b ?? 0).getTime();
  return (a ?? '') === (b ?? '');
};

/** Returns human labels of tracked fields whose value differs between `current` and `updates`. */
export function diffTrackedFields(current, updates) {
  return Object.keys(TRACKED)
    .filter((key) => updates[key] !== undefined && !same(current[key], updates[key]))
    .map((key) => TRACKED[key]);
}
