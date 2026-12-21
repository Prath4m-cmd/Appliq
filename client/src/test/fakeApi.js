// In-memory stand-in for the REST API, plugged into the axios instance as its adapter.
// It lets UI tests run without a server or database. It is NOT a test of the real backend.
import { AxiosError } from 'axios';
import { api } from '../services/api.js';

const STATUSES = ['Applied', 'Under Review', 'Assessment', 'Interview', 'Offer', 'Rejected', 'Withdrawn'];

export function installFakeApi({ loggedIn = false, apps = [] } = {}) {
  const state = { user: loggedIn ? { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' } : null, apps: [...apps], events: [], calls: [] };
  let n = 100;

  const respond = (config, status, body) => {
    const response = { data: body, status, statusText: String(status), headers: {}, config };
    if (status >= 400) throw new AxiosError('fail', 'ERR', config, null, response);
    return response;
  };
  const err = (config, status, message, details) => respond(config, status, { success: false, error: { code: 'X', message, details } });
  const ok = (config, data, extra = {}, status = 200) => respond(config, status, { success: true, data, ...extra });

  api.defaults.adapter = async (config) => {
    const method = config.method.toUpperCase();
    const url = config.url;
    const body = config.data ? JSON.parse(config.data) : {};
    const params = config.params || {};
    state.calls.push(`${method} ${url}`);

    if (method === 'GET' && url === '/auth/me') return state.user ? ok(config, { user: state.user }) : err(config, 401, 'Authentication required');
    if (method === 'POST' && url === '/auth/login') {
      if (body.password !== 'Passw0rdOK') return err(config, 401, 'Invalid email or password');
      state.user = { id: 'u1', name: 'Ada Lovelace', email: body.email, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' };
      return ok(config, { user: state.user });
    }
    if (method === 'POST' && url === '/auth/logout') { state.user = null; return ok(config, { message: 'Signed out' }); }
    if (!state.user) return err(config, 401, 'Authentication required');

    if (method === 'GET' && url === '/dashboard/stats') {
      const c = (s) => state.apps.filter((a) => a.status === s).length;
      return ok(config, {
        total: state.apps.length,
        counts: { applied: c('Applied'), underReview: c('Under Review'), assessment: c('Assessment'), interview: c('Interview'), offer: c('Offer'), rejected: c('Rejected'), withdrawn: c('Withdrawn') },
        byStatus: STATUSES.map((status) => ({ status, count: c(status) })),
        activity: Array.from({ length: 30 }, (_, i) => ({ date: `2026-03-${String(i + 1).padStart(2, '0')}`, count: 0 })),
      });
    }
    if (method === 'GET' && url === '/dashboard/recent') {
      return ok(config, { applications: state.apps.slice(0, 5), activity: state.events.slice(0, 8).map((e) => ({ ...e, application: { id: e.applicationId, company: 'x', role: 'y' } })) });
    }
    if (method === 'GET' && url === '/applications') {
      let items = state.apps.filter((a) => (!params.status || params.status.split(',').includes(a.status)) && (!params.q || `${a.company} ${a.role}`.toLowerCase().includes(params.q.toLowerCase())));
      const total = items.length;
      const limit = Number(params.limit) || 10; const page = Number(params.page) || 1;
      items = items.slice((page - 1) * limit, page * limit);
      return ok(config, items, { pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
    }
    if (method === 'POST' && url === '/applications') {
      const a = { id: `a${++n}`, userId: 'u1', location: '', jobUrl: '', jobDescription: '', notes: '', source: 'Manual', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...body };
      state.apps.unshift(a);
      state.events.unshift({ id: `e${++n}`, applicationId: a.id, eventType: 'created', description: `Application created for ${a.role} at ${a.company}`, eventDate: new Date().toISOString() });
      return ok(config, { application: a }, {}, 201);
    }
    const m = url.match(/^\/applications\/([^/]+)(\/events)?$/);
    if (m) {
      const a = state.apps.find((x) => x.id === m[1]);
      if (!a) return err(config, 404, 'Application not found');
      if (m[2]) return ok(config, { events: state.events.filter((e) => e.applicationId === a.id) });
      if (method === 'GET') return ok(config, { application: a });
      if (method === 'PUT') {
        if (body.status && body.status !== a.status) state.events.unshift({ id: `e${++n}`, applicationId: a.id, eventType: 'status_changed', description: `Status changed from ${a.status} to ${body.status}`, eventDate: new Date().toISOString() });
        Object.assign(a, body, { updatedAt: new Date().toISOString() });
        return ok(config, { application: a });
      }
      if (method === 'DELETE') { state.apps = state.apps.filter((x) => x.id !== a.id); return ok(config, { message: 'deleted' }); }
    }
    return err(config, 404, `Unhandled fake route ${method} ${url}`);
  };
  return state;
}

export const sampleApp = (over = {}) => ({
  id: 'a1', userId: 'u1', company: 'Acme', role: 'Backend Engineer', location: 'Remote', employmentType: 'Full-time', status: 'Applied',
  appliedDate: '2026-03-01T00:00:00.000Z', jobUrl: 'https://acme.com/jobs/1', jobDescription: 'Build APIs', notes: 'Referred by Sam', source: 'Manual',
  createdAt: '2026-03-01T10:00:00Z', updatedAt: '2026-03-02T10:00:00Z', ...over,
});
