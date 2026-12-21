// HTTP-level tests that never touch the database (auth/validation/security run before any query).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../../src/app.js';

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };

describe('API surface without a database', () => {
  it('GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.status, 'ok');
  });

  it('sets Helmet security headers and hides x-powered-by', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['content-security-policy']);
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('protects every private route with 401 when unauthenticated', async () => {
    const id = '507f1f77bcf86cd799439011';
    const calls = [
      request(app).get('/api/auth/me'),
      request(app).get('/api/applications'),
      request(app).get(`/api/applications/${id}`),
      request(app).post('/api/applications').set(XHR).send({ company: 'A', role: 'B' }),
      request(app).put(`/api/applications/${id}`).set(XHR).send({ notes: 'x' }),
      request(app).delete(`/api/applications/${id}`).set(XHR),
      request(app).get(`/api/applications/${id}/events`),
      request(app).get('/api/dashboard/stats'),
      request(app).get('/api/dashboard/recent'),
    ];
    for (const res of await Promise.all(calls)) {
      assert.equal(res.status, 401, `${res.req.method} ${res.req.path}`);
      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'UNAUTHENTICATED');
    }
  });

  it('rejects forged / wrongly-signed / expired tokens', async () => {
    const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'a-completely-different-secret-value-1234567');
    const expired = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET, { expiresIn: -10 });
    const none = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from('{"sub":"507f1f77bcf86cd799439011"}').toString('base64url')}.`;
    for (const token of [forged, expired, none, 'garbage']) {
      const res = await request(app).get('/api/auth/me').set('Cookie', `applytrack_token=${token}`);
      assert.equal(res.status, 401);
      assert.equal(res.body.error.code, 'INVALID_SESSION');
    }
  });

  it('validates register/login bodies before touching the DB (400 with field details)', async () => {
    const res = await request(app).post('/api/auth/register').set(XHR).send({ name: 'A', email: 'bad', password: '1' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(res.body.error.details.map((d) => d.field).sort(), ['email', 'name', 'password']);

    const login = await request(app).post('/api/auth/login').set(XHR).send({ email: { $ne: '' }, password: { $ne: '' } });
    assert.equal(login.status, 400);
  });

  it('blocks state-changing requests without the custom header (CSRF guard)', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.co', password: 'x' });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'CSRF_BLOCKED');
  });

  it('returns 400 for malformed JSON and 404 for unknown routes', async () => {
    const bad = await request(app).post('/api/auth/login').set(XHR).set('Content-Type', 'application/json').send('{oops');
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, 'INVALID_JSON');
    const nf = await request(app).get('/api/nope');
    assert.equal(nf.status, 404);
  });

  it('logout clears the cookie', async () => {
    const res = await request(app).post('/api/auth/logout').set(XHR);
    assert.equal(res.status, 200);
    const cookie = res.headers['set-cookie'].join(';');
    assert.match(cookie, /applytrack_token=;/);
    assert.match(cookie, /HttpOnly/i);
  });

  it('CORS: allows the configured origin with credentials, not others', async () => {
    const good = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    assert.equal(good.headers['access-control-allow-origin'], 'http://localhost:5173');
    assert.equal(good.headers['access-control-allow-credentials'], 'true');
    const evil = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    assert.equal(evil.headers['access-control-allow-origin'], undefined);
  });
});
