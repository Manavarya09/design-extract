import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCreateBody, parseUpdateBody, mapMonitorError, publicMonitor, assertPublicCompat, isUuid } from './monitors-api.js';

const PID = '11111111-1111-1111-1111-111111111111';

test('a create body needs a url, a valid interval and a project', () => {
  const ok = parseCreateBody({ url: ' https://a.com ', interval_hours: 24, project_id: PID });
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.value, { url: 'https://a.com', intervalHours: 24, minSeverity: 'minor', projectId: PID, projectName: '' });
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: 168, project_name: 'Stripe' }).ok, true);
  assert.equal(parseCreateBody(null).ok, false);
  assert.equal(parseCreateBody({ interval_hours: 24, project_id: PID }).code, 'bad_url');
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: 12, project_id: PID }).code, 'bad_interval');
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: 24 }).ok, false);
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: 24, project_id: 'nope' }).ok, false);
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: 24, project_id: PID, min_severity: 'loud' }).ok, false);
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: 24, project_name: 'x'.repeat(81) }).ok, false);
});

test('the three cadences are daily, every 3 days and weekly', () => {
  for (const h of [24, 72, 168]) assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: h, project_name: 'p' }).ok, true);
  assert.equal(parseCreateBody({ url: 'https://a.com', interval_hours: '72', project_name: 'p' }).ok, true);
});

test('update bodies: pause, resume, delete, retune', () => {
  assert.deepEqual(parseUpdateBody({ action: 'pause' }).value, { status: 'paused' });
  assert.deepEqual(parseUpdateBody({ action: 'resume' }).value, { status: 'active' });
  assert.deepEqual(parseUpdateBody({ action: 'delete' }).value, { delete: true });
  assert.deepEqual(parseUpdateBody({ interval_hours: 72, notify_email: false }).value, { intervalHours: 72, notifyEmail: false });
  assert.equal(parseUpdateBody({ action: 'explode' }).ok, false);
  assert.equal(parseUpdateBody({ status: 'failing' }).ok, false);
  assert.equal(parseUpdateBody({ interval_hours: 5 }).ok, false);
  assert.equal(parseUpdateBody({ notify_email: 'yes' }).ok, false);
  assert.equal(parseUpdateBody({}).ok, false);
});

test('database errors become the right HTTP answers', () => {
  assert.equal(mapMonitorError('monitor_limit', { max_monitors: 0 }).status, 402);
  assert.equal(mapMonitorError('monitor_limit', { max_monitors: 0 }).code, 'subscribe');
  const full = mapMonitorError('monitor_limit', { max_monitors: 10 });
  assert.equal(full.status, 409);
  assert.match(full.error, /10 monitors/);
  assert.equal(mapMonitorError('interval_too_short', { min_interval_hours: 24 }).status, 400);
  assert.equal(mapMonitorError('project_not_found').status, 404);
  assert.equal(mapMonitorError('monitor_not_found').status, 404);
  assert.equal(mapMonitorError('duplicate key value violates unique constraint "monitors_user_project_url"').status, 409);
  const other = mapMonitorError('connection refused to 10.0.0.1');
  assert.equal(other.status, 500);
  assert.ok(!other.error.includes('10.0.0.1'), 'internals are not leaked');
});

test('the public monitor hides the pending candidate and webhook', () => {
  const row = { id: 'a', project_id: 'p', url: 'u', interval_hours: 24, min_severity: 'minor', notify_email: true, status: 'active',
    next_run_at: 'n', last_checked_at: null, last_error: null, consecutive_failures: 0, created_at: 'c', pending: { changes: ['x'] }, webhook_url: 'https://h' };
  const pub = publicMonitor(row, { outcome: 'unchanged' });
  assert.equal(pub.pending, undefined);
  assert.equal(pub.webhook_url, undefined);
  assert.equal(pub.last_check.outcome, 'unchanged');
});

test('monitor addresses are checked for being public', async () => {
  assert.equal((await assertPublicCompat('https://example.com/')).ok, true);
  assert.equal((await assertPublicCompat('http://127.0.0.1/')).ok, false);
  assert.equal((await assertPublicCompat('http://169.254.169.254/')).ok, false);
});

test('uuid check', () => {
  assert.equal(isUuid(PID), true);
  assert.equal(isUuid('1; drop table'), false);
});
