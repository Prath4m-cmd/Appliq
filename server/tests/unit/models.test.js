import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import mongoose from 'mongoose';
import { Application } from '../../src/models/Application.js';
import { ApplicationEvent } from '../../src/models/ApplicationEvent.js';
import { User } from '../../src/models/User.js';

const oid = () => new mongoose.Types.ObjectId();

describe('models (schema level, no database)', () => {
  it('User.toJSON never includes passwordHash and exposes id', () => {
    const u = new User({ name: 'Ada', email: 'ADA@Example.com ', passwordHash: '$2b$12$abc' });
    const json = u.toJSON();
    assert.equal('passwordHash' in json, false);
    assert.equal('_id' in json, false);
    assert.equal(json.id, u._id.toString());
    assert.equal(json.email, 'ada@example.com');
    assert.equal(JSON.stringify(u).includes('passwordHash'), false);
  });
  it('User requires name, email and passwordHash; email is unique-indexed', () => {
    const err = new User({}).validateSync();
    assert.deepEqual(Object.keys(err.errors).sort(), ['email', 'name', 'passwordHash']);
    const unique = User.schema.indexes().some(([f, o]) => f.email === 1 && o.unique);
    assert.equal(unique, true);
  });
  it('Application requires userId/company/role, applies defaults, and enforces enums', () => {
    const err = new Application({}).validateSync();
    assert.deepEqual(Object.keys(err.errors).sort(), ['company', 'role', 'userId']);
    const a = new Application({ userId: oid(), company: ' Acme ', role: 'Dev' });
    assert.equal(a.validateSync(), undefined);
    assert.deepEqual([a.company, a.status, a.employmentType, a.source], ['Acme', 'Applied', 'Full-time', 'Manual']);
    assert.ok(a.appliedDate instanceof Date);
    assert.ok(new Application({ userId: oid(), company: 'A', role: 'B', status: 'Hired' }).validateSync().errors.status);
    assert.ok(new Application({ userId: oid(), company: 'A', role: 'B', employmentType: 'Gig' }).validateSync().errors.employmentType);
    assert.ok(new Application({ userId: oid(), company: 'A', role: 'B', source: 'Fax' }).validateSync().errors.source);
  });
  it('Application.toJSON exposes id and string userId', () => {
    const uid = oid();
    const json = new Application({ userId: uid, company: 'A', role: 'B' }).toJSON();
    assert.equal(typeof json.id, 'string');
    assert.equal(json.userId, uid.toString());
    assert.equal('_id' in json, false);
  });
  it('ApplicationEvent requires userId/applicationId/eventType and validates enums', () => {
    const err = new ApplicationEvent({}).validateSync();
    assert.deepEqual(Object.keys(err.errors).sort(), ['applicationId', 'eventType', 'userId']);
    const e = new ApplicationEvent({ userId: oid(), applicationId: oid(), eventType: 'status_changed', previousStatus: 'Applied', newStatus: 'Offer' });
    assert.equal(e.validateSync(), undefined);
    assert.ok(new ApplicationEvent({ userId: oid(), applicationId: oid(), eventType: 'deleted' }).validateSync().errors.eventType);
  });
  it('declares the query indexes the list/dashboard endpoints rely on', () => {
    const keys = Application.schema.indexes().map(([f]) => Object.keys(f).join(','));
    assert.ok(keys.includes('userId,status') && keys.includes('userId,appliedDate') && keys.includes('userId,updatedAt'));
  });
});
