/**
 * Full end-to-end API tests against a REAL MongoDB.
 *
 * By default a throwaway in-memory MongoDB is started with mongodb-memory-server
 * (downloads a mongod binary on first run, then cached).
 * Alternatively set TEST_MONGO_URI to a DISPOSABLE database (it is wiped!) to use your own server.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';

let mongod;
let app;
const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

const agent = () => {
  const a = request.agent(app);
  const wrap = (m) => (url) => a[m](url).set(XHR);
  return { get: wrap('get'), post: wrap('post'), put: wrap('put'), delete: wrap('delete') };
};

async function register(a, name, email, password = 'Passw0rdOK') {
  return a.post('/api/auth/register').send({ name, email, password });
}

before(async () => {
  const { connectDB } = await import('../../src/config/db.js');
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri('applytrack_test');
  }
  await connectDB(uri);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build unique indexes
  ({ default: app } = await import('../../src/app.js'));
});

after(async () => {
  await mongoose.connection.dropDatabase().catch(() => {});
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('1-4. Authentication', () => {
  const a = agent();
  it('1. registers a user, sets an HttpOnly cookie, never returns passwordHash', async () => {
    const res = await register(a, 'Ada Lovelace', 'ada@example.com');
    assert.equal(res.status, 201);
    assert.equal(res.body.data.user.email, 'ada@example.com');
    assert.equal('passwordHash' in res.body.data.user, false);
    assert.equal(JSON.stringify(res.body).includes('passwordHash'), false);
    const cookie = res.headers['set-cookie'].join(';');
    assert.match(cookie, /applytrack_token=/);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
  });
  it('1b. stores a bcrypt hash, not the password', async () => {
    const { User } = await import('../../src/models/User.js');
    const u = await User.findOne({ email: 'ada@example.com' }).select('+passwordHash');
    assert.match(u.passwordHash, /^\$2[aby]\$/);
    assert.notEqual(u.passwordHash, 'Passw0rdOK');
  });
  it('1c. rejects duplicate emails (case-insensitive) with 409', async () => {
    const res = await register(agent(), 'Other', 'ADA@example.com');
    assert.equal(res.status, 409);
  });
  it('2. logs in with valid credentials and keeps the session via /me', async () => {
    const b = agent();
    const login = await b.post('/api/auth/login').send({ email: 'ada@example.com', password: 'Passw0rdOK' });
    assert.equal(login.status, 200);
    const me = await b.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.name, 'Ada Lovelace');
  });
  it('3. rejects wrong password and unknown email with the same generic 401', async () => {
    const wrong = await agent().post('/api/auth/login').send({ email: 'ada@example.com', password: 'WrongPass1' });
    const unknown = await agent().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'WrongPass1' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.error.message, unknown.body.error.message);
  });
  it('4. protected routes reject anonymous users; logout ends the session', async () => {
    const b = agent();
    await b.post('/api/auth/login').send({ email: 'ada@example.com', password: 'Passw0rdOK' });
    assert.equal((await b.get('/api/applications')).status, 200);
    const out = await b.post('/api/auth/logout');
    assert.equal(out.status, 200);
    assert.equal((await b.get('/api/auth/me')).status, 401);
    assert.equal((await agent().get('/api/dashboard/stats')).status, 401);
  });
});

describe('5-13. Applications, events, dashboard, search, pagination', () => {
  const a = agent();
  let first;

  before(async () => { await register(a, 'Grace Hopper', 'grace@example.com'); });

  it('5. creates an application (defaults applied, userId ignored from body) + "created" event', async () => {
    const res = await a.post('/api/applications').send({ company: 'Acme', role: 'Backend Engineer', location: 'Remote', userId: '507f1f77bcf86cd799439011', jobUrl: 'https://acme.com/jobs/1', appliedDate: daysAgo(60) });
    assert.equal(res.status, 201);
    first = res.body.data.application;
    assert.equal(first.status, 'Applied');
    assert.equal(first.employmentType, 'Full-time');
    assert.equal(first.source, 'Manual');
    assert.notEqual(first.userId, '507f1f77bcf86cd799439011');
    const ev = await a.get(`/api/applications/${first.id}/events`);
    assert.equal(ev.body.data.events.length, 1);
    assert.equal(ev.body.data.events[0].eventType, 'created');
  });
  it('5b. rejects invalid payloads (missing role, bad URL, bad status)', async () => {
    assert.equal((await a.post('/api/applications').send({ company: 'X' })).status, 400);
    assert.equal((await a.post('/api/applications').send({ company: 'X', role: 'Y', jobUrl: 'javascript:alert(1)' })).status, 400);
    assert.equal((await a.post('/api/applications').send({ company: 'X', role: 'Y', status: 'Hired' })).status, 400);
  });
  it('6. retrieves one application and the list', async () => {
    const one = await a.get(`/api/applications/${first.id}`);
    assert.equal(one.status, 200);
    assert.equal(one.body.data.application.company, 'Acme');
    const list = await a.get('/api/applications');
    assert.equal(list.body.pagination.total, 1);
    assert.equal(list.body.data[0].id, first.id);
    assert.equal((await a.get('/api/applications/not-an-id')).status, 400);
    assert.equal((await a.get('/api/applications/507f1f77bcf86cd799439011')).status, 404);
  });
  it('7+9+10. updates fields and status; creates "updated" and "status_changed" events', async () => {
    const res = await a.put(`/api/applications/${first.id}`).send({ role: 'Senior Backend Engineer', notes: 'Referred by Sam', status: 'Interview' });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.application.status, 'Interview');
    assert.equal(res.body.data.application.role, 'Senior Backend Engineer');
    const events = (await a.get(`/api/applications/${first.id}/events`)).body.data.events;
    const types = events.map((e) => e.eventType).sort();
    assert.deepEqual(types, ['created', 'status_changed', 'updated']);
    const sc = events.find((e) => e.eventType === 'status_changed');
    assert.equal(sc.previousStatus, 'Applied');
    assert.equal(sc.newStatus, 'Interview');
    assert.match(events.find((e) => e.eventType === 'updated').description, /role, notes/);
  });
  it('9b. a no-op update creates no extra events; same-status PUT is ignored', async () => {
    await a.put(`/api/applications/${first.id}`).send({ role: 'Senior Backend Engineer', status: 'Interview' });
    assert.equal((await a.get(`/api/applications/${first.id}/events`)).body.data.events.length, 3);
  });
  it('9c. enforces transition rules: Rejected can only be reopened as Applied', async () => {
    assert.equal((await a.put(`/api/applications/${first.id}`).send({ status: 'Rejected' })).status, 200);
    const bad = await a.put(`/api/applications/${first.id}`).send({ status: 'Offer' });
    assert.equal(bad.status, 409);
    assert.equal(bad.body.error.code, 'INVALID_STATUS_TRANSITION');
    assert.equal((await a.put(`/api/applications/${first.id}`).send({ status: 'Applied' })).status, 200);
  });

  it('11. dashboard stats come from real data', async () => {
    const seed = [
      ['Globex', 'Data Analyst', 'Under Review'], ['Initech', 'QA Engineer', 'Assessment'],
      ['Umbrella', 'SRE', 'Interview'], ['Hooli', 'Platform Engineer', 'Offer'],
      ['Pied Piper', 'Compression Engineer', 'Rejected'], ['Soylent', 'Chef', 'Withdrawn'],
    ];
    for (const [company, role, status] of seed) {
      assert.equal((await a.post('/api/applications').send({ company, role, status, appliedDate: new Date().toISOString().slice(0, 10) })).status, 201);
    }
    const { data } = (await a.get('/api/dashboard/stats')).body;
    assert.equal(data.total, 7);
    assert.deepEqual(data.counts, { applied: 1, underReview: 1, assessment: 1, interview: 1, offer: 1, rejected: 1, withdrawn: 1 });
    assert.equal(data.byStatus.length, 7);
    assert.equal(data.activity.length, 30);
    assert.equal(data.activity.reduce((s, d) => s + d.count, 0), 6); // 6 seeded today; the 60-day-old one is outside the 30-day window
    assert.equal(data.activity.at(-1).count, 6);
    const recent = (await a.get('/api/dashboard/recent')).body.data;
    assert.equal(recent.applications.length, 5);
    assert.ok(recent.activity.length > 0 && recent.activity[0].application?.company);
  });

  it('12. search, status filters and sorting', async () => {
    const q = async (qs) => (await a.get(`/api/applications?${qs}`)).body;
    assert.equal((await q('q=globex')).pagination.total, 1);
    assert.equal((await q('q=engineer')).pagination.total, 4); // Senior Backend / QA / Platform / Compression
    assert.equal((await q('q=remote')).pagination.total, 1); // location search
    assert.equal((await q('q=.*')).pagination.total, 0); // regex chars are escaped, not interpreted
    assert.equal((await q('status=Offer')).pagination.total, 1);
    assert.equal((await q('status=Offer,Rejected')).pagination.total, 2);
    assert.equal((await q('status=Nope')).success, false);
    const asc = (await q('sortBy=company&sortOrder=asc')).data.map((x) => x.company);
    assert.deepEqual(asc, [...asc].sort((x, y) => x.localeCompare(y)));
    const desc = (await q('sortBy=company&sortOrder=desc')).data.map((x) => x.company);
    assert.deepEqual(desc, asc.slice().reverse());
  });
  it('13. paginates without overlap or gaps', async () => {
    const p1 = (await a.get('/api/applications?limit=3&page=1&sortBy=company&sortOrder=asc')).body;
    const p2 = (await a.get('/api/applications?limit=3&page=2&sortBy=company&sortOrder=asc')).body;
    const p3 = (await a.get('/api/applications?limit=3&page=3&sortBy=company&sortOrder=asc')).body;
    assert.deepEqual(p1.pagination, { page: 1, limit: 3, total: 7, totalPages: 3 });
    assert.deepEqual([p1.data.length, p2.data.length, p3.data.length], [3, 3, 1]);
    const ids = [...p1.data, ...p2.data, ...p3.data].map((x) => x.id);
    assert.equal(new Set(ids).size, 7);
    assert.equal((await a.get('/api/applications?limit=3&page=9')).body.data.length, 0);
  });

  it('8. deletes an application and its events', async () => {
    const { Application } = await import('../../src/models/Application.js');
    const { ApplicationEvent } = await import('../../src/models/ApplicationEvent.js');
    const res = await a.delete(`/api/applications/${first.id}`);
    assert.equal(res.status, 200);
    assert.equal((await a.get(`/api/applications/${first.id}`)).status, 404);
    assert.equal(await Application.countDocuments({ _id: first.id }), 0);
    assert.equal(await ApplicationEvent.countDocuments({ applicationId: first.id }), 0);
    assert.equal((await a.delete(`/api/applications/${first.id}`)).status, 404);
  });
});

describe('14. User data isolation', () => {
  const alice = agent();
  const bob = agent();
  let aliceApp;

  before(async () => {
    await register(alice, 'Alice', 'alice@example.com');
    await register(bob, 'Bob', 'bob@example.com');
    aliceApp = (await alice.post('/api/applications').send({ company: 'SecretCo', role: 'Spy' })).body.data.application;
  });

  it("Bob cannot read, list, update, delete, or see events/stats of Alice's application", async () => {
    const id = aliceApp.id;
    assert.equal((await bob.get(`/api/applications/${id}`)).status, 404);
    assert.equal((await bob.put(`/api/applications/${id}`).send({ company: 'Hacked' })).status, 404);
    assert.equal((await bob.delete(`/api/applications/${id}`)).status, 404);
    assert.equal((await bob.get(`/api/applications/${id}/events`)).status, 404);
    const list = await bob.get('/api/applications?q=SecretCo');
    assert.equal(list.body.pagination.total, 0);
    const stats = (await bob.get('/api/dashboard/stats')).body.data;
    assert.equal(stats.total, 0);
    const recent = (await bob.get('/api/dashboard/recent')).body.data;
    assert.deepEqual([recent.applications.length, recent.activity.length], [0, 0]);
  });
  it("Alice's data is untouched after Bob's attempts", async () => {
    const res = await alice.get(`/api/applications/${aliceApp.id}`);
    assert.equal(res.body.data.application.company, 'SecretCo');
    assert.equal((await alice.get(`/api/applications/${aliceApp.id}/events`)).body.data.events.length, 1);
  });
  it('cannot reassign ownership via userId in an update body', async () => {
    const { User } = await import('../../src/models/User.js');
    const bobUser = await User.findOne({ email: 'bob@example.com' });
    await alice.put(`/api/applications/${aliceApp.id}`).send({ notes: 'x', userId: String(bobUser._id) });
    assert.equal((await bob.get(`/api/applications/${aliceApp.id}`)).status, 404);
  });
});
