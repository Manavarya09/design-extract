// Market Intel: plan caps (JS and SQL agree with JOB_LIMITS) and the schedule.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JOB_LIMITS, jobLines } from './plan.js';
import { briefDue, canAddSite, instantAllowed, INSTANT_MAX_PER_DAY, intelLimits, nextCheckAt } from './intel/plan.js';

const SQL = readFileSync(new URL('../supabase/migrations/20261113000300_intel.sql', import.meta.url), 'utf8');

test('competitor caps are JOB_LIMITS: free 0, pro 5, team 20, agency 100', () => {
  assert.deepEqual(['free', 'pro', 'team', 'agency'].map((k) => intelLimits(k).competitors), [0, 5, 20, 100]);
  for (const k of ['free', 'pro', 'team', 'agency']) assert.equal(intelLimits(k).competitors, JOB_LIMITS[k].competitors);
  assert.equal(intelLimits('nope').plan, 'free');
});

test('the migration has the same numbers as the JS', () => {
  for (const k of ['free', 'pro', 'team', 'agency']) {
    const l = intelLimits(k);
    const row = new RegExp(`\\('${k}',\\s*(\\d+),\\s*(null::int|\\d+),\\s*(\\d+),\\s*(\\d+),\\s*(true|false)\\)`).exec(SQL);
    assert.ok(row, `row for ${k}`);
    assert.equal(Number(row[1]), l.competitors, `${k} competitors`);
    assert.equal(row[2] === 'null::int' ? null : Number(row[2]), l.checkHours, `${k} check hours`);
    assert.equal(Number(row[3]), l.watchlists, `${k} watchlists`);
    assert.equal(Number(row[4]), l.lane, `${k} lane`);
    assert.equal(row[5] === 'true', l.whiteLabel, `${k} white label`);
  }
});

test('daily checks on every paid plan, white-label only on Agency, higher lanes for bigger plans', () => {
  assert.equal(intelLimits('free').checkHours, null);
  for (const k of ['pro', 'team', 'agency']) assert.equal(intelLimits(k).checkHours, 24);
  assert.deepEqual(['pro', 'team', 'agency'].map((k) => intelLimits(k).whiteLabel), [false, false, true]);
  assert.ok(intelLimits('agency').lane > intelLimits('team').lane && intelLimits('team').lane > intelLimits('pro').lane);
});

test('plan copy names the competitor allowance', () => {
  assert.match(jobLines('pro').find((l) => l.job === 'intel').label, /^5 competitors watched daily/);
  assert.match(jobLines('team').find((l) => l.job === 'intel').label, /^20 competitors/);
  assert.match(jobLines('agency').find((l) => l.job === 'intel').label, /^100 competitors.*white-label/);
});

test('canAddSite: free refused, the cap holds, your own site is free once', () => {
  assert.equal(canAddSite({ planKey: 'free', used: 0 }).code, 'pro_only');
  assert.equal(canAddSite({ planKey: 'pro', used: 4 }).ok, true);
  assert.equal(canAddSite({ planKey: 'pro', used: 5 }).code, 'competitor_limit');
  assert.equal(canAddSite({ planKey: 'pro', used: 5, role: 'own' }).ok, true);
  assert.equal(canAddSite({ planKey: 'pro', used: 0, role: 'own', watchlistHasOwn: true }).code, 'own_exists');
  assert.equal(canAddSite({ planKey: 'team', used: 19 }).ok, true);
  assert.equal(canAddSite({ planKey: 'team', used: 20 }).ok, false);
  assert.equal(canAddSite({ planKey: 'agency', used: 99 }).ok, true);
  assert.equal(canAddSite({ planKey: 'agency', used: 100 }).ok, false);
});

test('the brief is due on Monday from 07:00 UTC, once per ISO week, and catches up', () => {
  const mon6 = new Date('2026-11-09T06:59:00Z'), mon7 = new Date('2026-11-09T07:00:00Z'), wed = new Date('2026-11-11T12:00:00Z');
  assert.equal(briefDue('2026-W45', mon6), false);
  assert.equal(briefDue('2026-W45', mon7), true);
  assert.equal(briefDue('2026-W46', mon7), false);
  assert.equal(briefDue('2026-W45', wed), true, 'missed Monday: caught up later that week');
  assert.equal(briefDue('2026-W46', wed), false);
});

test('next check: a day later plus a stable jitter of up to two hours; none on free', () => {
  const now = Date.parse('2026-11-09T09:00:00Z');
  const a = nextCheckAt('pro', 'comp-1', now).getTime();
  assert.equal(a, nextCheckAt('pro', 'comp-1', now).getTime());
  assert.ok(a - now >= 24 * 3600e3 && a - now < 26 * 3600e3);
  assert.equal(nextCheckAt('free', 'comp-1', now), null);
});

test('instant alerts are capped per user per day', () => {
  assert.equal(instantAllowed(0), true);
  assert.equal(instantAllowed(INSTANT_MAX_PER_DAY), false);
});
