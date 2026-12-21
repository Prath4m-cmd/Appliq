import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkTransition, diffTrackedFields } from '../../src/utils/applicationRules.js';
import { activityStartDate, buildActivitySeries } from '../../src/utils/activity.js';
import { escapeRegex, isHttpUrl } from '../../src/utils/text.js';
import { buildCookieOptions } from '../../src/services/tokenService.js';

describe('status transitions', () => {
  it('treats same status as unchanged', () => assert.deepEqual(checkTransition('Applied', 'Applied'), { ok: false, reason: 'unchanged' }));
  it('allows moving between active stages, including skipping', () => {
    assert.equal(checkTransition('Applied', 'Interview').ok, true);
    assert.equal(checkTransition('Interview', 'Under Review').ok, true);
    assert.equal(checkTransition('Offer', 'Rejected').ok, true);
    assert.equal(checkTransition('Assessment', 'Withdrawn').ok, true);
  });
  it('only lets Rejected/Withdrawn reopen as Applied', () => {
    assert.equal(checkTransition('Rejected', 'Applied').ok, true);
    assert.equal(checkTransition('Withdrawn', 'Applied').ok, true);
    assert.equal(checkTransition('Rejected', 'Interview').ok, false);
    assert.equal(checkTransition('Withdrawn', 'Offer').ok, false);
  });
});

describe('diffTrackedFields', () => {
  const current = { company: 'Acme', role: 'Dev', location: '', appliedDate: new Date('2026-01-01'), notes: 'a' };
  it('reports only changed tracked fields', () => {
    assert.deepEqual(diffTrackedFields(current, { company: 'Acme', role: 'Senior Dev', notes: 'b' }), ['role', 'notes']);
  });
  it('compares dates by value and ignores undefined / untracked keys', () => {
    assert.deepEqual(diffTrackedFields(current, { appliedDate: new Date('2026-01-01'), location: undefined, status: 'Offer' }), []);
    assert.deepEqual(diffTrackedFields(current, { appliedDate: new Date('2026-01-02') }), ['applied date']);
  });
});

describe('activity series', () => {
  it('fills missing days with zero, oldest first, inclusive of today', () => {
    const now = new Date('2026-03-10T15:00:00Z');
    const s = buildActivitySeries([{ _id: '2026-03-10', count: 2 }, { _id: '2026-03-08', count: 1 }], 5, now);
    assert.deepEqual(s.map((x) => x.date), ['2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10']);
    assert.deepEqual(s.map((x) => x.count), [0, 0, 1, 0, 2]);
    assert.equal(activityStartDate(5, now).toISOString(), '2026-03-06T00:00:00.000Z');
  });
});

describe('text utils', () => {
  it('escapes regex metacharacters', () => {
    assert.equal(escapeRegex('a.b*c(d)'), 'a\\.b\\*c\\(d\\)');
    assert.equal(new RegExp(escapeRegex('C++ (Dev)'), 'i').test('Senior c++ (dev) role'), true);
  });
  it('accepts only http(s) URLs', () => {
    assert.equal(isHttpUrl('https://a.com/x?y=1'), true);
    assert.equal(isHttpUrl('javascript:alert(1)'), false);
    assert.equal(isHttpUrl('//a.com'), false);
  });
});

describe('auth cookie options', () => {
  it('is httpOnly, lax and not secure in development', () => {
    const o = buildCookieOptions({ isProd: false, sameSite: 'lax', days: 7 });
    assert.deepEqual([o.httpOnly, o.secure, o.sameSite, o.maxAge], [true, false, 'lax', 7 * 86400000]);
  });
  it('is secure in production and whenever SameSite=None', () => {
    assert.equal(buildCookieOptions({ isProd: true, sameSite: 'lax', days: 1 }).secure, true);
    assert.equal(buildCookieOptions({ isProd: false, sameSite: 'none', days: 1 }).secure, true);
  });
});
