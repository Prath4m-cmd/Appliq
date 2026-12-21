import { STATUSES, TERMINAL_STATUSES } from './constants.js';

// Mirrors server/src/utils/applicationRules.js (the server is the source of truth).
export function checkTransition(from, to) {
  if (from === to) return { ok: false, reason: 'Already in this status.' };
  if (TERMINAL_STATUSES.includes(from) && to !== 'Applied') {
    return { ok: false, reason: `A ${from.toLowerCase()} application can only be reopened as Applied.` };
  }
  return { ok: true };
}

export const allowedStatuses = (current) => STATUSES.filter((s) => s === current || checkTransition(current, s).ok);
