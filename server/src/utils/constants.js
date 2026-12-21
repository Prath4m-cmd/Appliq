export const STATUSES = ['Applied', 'Under Review', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];
export const EMPLOYMENT_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract', 'Other'];
export const SOURCES = ['Manual', 'Email', 'Extension'];
export const EVENT_TYPES = ['created', 'status_changed', 'updated'];
// Statuses an application can only be reopened from (back to "Applied").
export const TERMINAL_STATUSES = ['Rejected', 'Withdrawn'];
export const AUTH_COOKIE = 'applytrack_token';
