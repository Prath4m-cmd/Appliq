import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loginSchema, registerSchema } from '../../src/validators/authValidators.js';
import { createApplicationSchema, listApplicationsQuerySchema, updateApplicationSchema } from '../../src/validators/applicationValidators.js';
import { idParamSchema } from '../../src/validators/common.js';

describe('auth validators', () => {
  it('normalises email and accepts a valid registration', () => {
    const r = registerSchema.parse({ name: '  Ada Lovelace ', email: ' ADA@Example.COM ', password: 'secret123' });
    assert.equal(r.email, 'ada@example.com');
    assert.equal(r.name, 'Ada Lovelace');
  });
  it('rejects weak / malformed registrations', () => {
    assert.equal(registerSchema.safeParse({ name: 'A', email: 'a@b.co', password: 'secret123' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'Ada', email: 'nope', password: 'secret123' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'Ada', email: 'a@b.co', password: 'short1' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'Ada', email: 'a@b.co', password: 'onlyletters' }).success, false);
    assert.equal(registerSchema.safeParse({ name: 'Ada', email: 'a@b.co', password: 'a1'.repeat(40) }).success, false);
  });
  it('rejects NoSQL-operator objects in credentials', () => {
    assert.equal(loginSchema.safeParse({ email: { $ne: '' }, password: { $ne: '' } }).success, false);
  });
});

describe('application validators', () => {
  it('applies defaults and strips unknown keys (no mass assignment)', () => {
    const r = createApplicationSchema.parse({ company: ' Acme ', role: 'Engineer', userId: 'x', source: 'Email', _id: 'y' });
    assert.equal(r.company, 'Acme');
    assert.equal(r.status, 'Applied');
    assert.equal(r.employmentType, 'Full-time');
    assert.equal('userId' in r, false);
    assert.equal('source' in r, false);
    assert.equal('_id' in r, false);
  });
  it('requires company and role', () => {
    assert.equal(createApplicationSchema.safeParse({ role: 'x' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ company: 'x' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ company: ' ', role: 'x' }).success, false);
  });
  it('validates job URLs (http/https only, empty allowed)', () => {
    const base = { company: 'A', role: 'B' };
    assert.equal(createApplicationSchema.safeParse({ ...base, jobUrl: 'https://jobs.acme.com/1' }).success, true);
    assert.equal(createApplicationSchema.safeParse({ ...base, jobUrl: '' }).success, true);
    assert.equal(createApplicationSchema.safeParse({ ...base, jobUrl: 'javascript:alert(1)' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ ...base, jobUrl: 'ftp://x.com' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ ...base, jobUrl: 'not a url' }).success, false);
  });
  it('validates enums and dates', () => {
    const base = { company: 'A', role: 'B' };
    assert.equal(createApplicationSchema.safeParse({ ...base, status: 'Hired' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ ...base, employmentType: 'Slave' }).success, false);
    assert.equal(createApplicationSchema.safeParse({ ...base, appliedDate: 'garbage' }).success, false);
    const d = createApplicationSchema.parse({ ...base, appliedDate: '2026-03-04' });
    assert.equal(d.appliedDate.toISOString(), '2026-03-04T00:00:00.000Z');
    assert.equal(createApplicationSchema.parse({ ...base, appliedDate: '' }).appliedDate, undefined);
  });
  it('update schema is partial but rejects empty bodies', () => {
    assert.equal(updateApplicationSchema.safeParse({}).success, false);
    assert.equal(updateApplicationSchema.safeParse({ notes: 'hi' }).success, true);
    assert.equal(updateApplicationSchema.safeParse({ company: '' }).success, false);
    assert.deepEqual(updateApplicationSchema.parse({ notes: 'hi', userId: 'zzz' }), { notes: 'hi' });
  });
  it('parses list query with defaults, comma statuses, and bounds', () => {
    const q = listApplicationsQuerySchema.parse({});
    assert.deepEqual([q.page, q.limit, q.sortBy, q.sortOrder, q.status], [1, 10, 'updatedAt', 'desc', []]);
    assert.deepEqual(listApplicationsQuerySchema.parse({ status: 'Applied, Offer' }).status, ['Applied', 'Offer']);
    assert.equal(listApplicationsQuerySchema.safeParse({ status: 'Nope' }).success, false);
    assert.equal(listApplicationsQuerySchema.safeParse({ page: '0' }).success, false);
    assert.equal(listApplicationsQuerySchema.safeParse({ limit: '9999' }).success, false);
    assert.equal(listApplicationsQuerySchema.safeParse({ sortBy: 'passwordHash' }).success, false);
    assert.equal(listApplicationsQuerySchema.safeParse({ status: ['Applied', 'Offer'] }).success, false);
  });
  it('validates id params', () => {
    assert.equal(idParamSchema.safeParse({ id: '507f1f77bcf86cd799439011' }).success, true);
    assert.equal(idParamSchema.safeParse({ id: 'abc' }).success, false);
  });
});
