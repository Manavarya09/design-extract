import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODE_REASON, FEATURES, REASONS, featureForPath, paywallCopy, paywallFor, reasonFor } from './paywall.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---- the audit: every code that rides on a 402 in the source is mapped ----

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { if (name !== 'node_modules') walk(p, out); }
    else if (/\.(js|mjs)$/.test(name) && !/\.test\./.test(name)) out.push(p);
  }
  return out;
}

// [{ file, line, code }] for every place the source answers 402.
export function find402Codes() {
  const found = [];
  // logos.js is SVG path data, where 402 is just a number.
  const files = [...walk(join(ROOT, 'lib')), ...walk(join(ROOT, 'app', 'api'))].filter((f) => !f.endsWith('stack-xray/logos.js') && !/lib\/(ai\/chat-completions|ai-atlas\.test)\.js$/.test(f)); // the AI files read an upstream provider's 402, they never answer one
  for (const file of files) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (!/\b402\b/.test(line)) return;
      const code = line.trim();
      if (code.startsWith('//') || code.startsWith('*') || /!==\s*402|402:\s*err|\]\.includes\(res\.status\)/.test(code)) return; // the last reads a status, it does not answer with one
      let m;
      let hit = null;
      if ((m = line.match(/\[402,\s*'([a-z][a-z_]*)'\s*,/))) hit = m[1];                    // [402, 'code', 'message']
      else if ((m = line.match(/^\s*([a-z_]+):\s*\[402,\s*'/))) hit = m[1];                   // key: [402, 'message'] (the key is the code)
      else if ((m = line.match(/fail\(402,\s*'([a-z_]+)'/))) hit = m[1];                      // fail(402, 'code', ...)
      else if ((m = line.match(/code:\s*'([a-z_]+)'/))) hit = m[1];                           // status: 402, code: 'x'
      else if ((m = line.match(/DsError\(\s*'([a-z_]+)'/))) hit = m[1];                       // new DsError('code', msg, 402)
      else if ((m = line.match(/ChangelogError\(\s*'([a-z_]+)'/))) hit = m[1];                // new ChangelogError('code', msg, 402)
      else if (/status:\s*402/.test(line)) {                                                  // code on a line just above
        for (let j = i - 1; j >= Math.max(0, i - 4) && !hit; j--) hit = lines[j].match(/code:\s*'([a-z_]+)'/)?.[1] || null;
      }
      found.push({ file: relative(ROOT, file), line: i + 1, code: hit });
    });
  }
  return found;
}

test('every 402 in the API has a code, and every code is mapped to a paywall reason', () => {
  const found = find402Codes();
  assert.ok(found.length >= 15, `expected to find the 402 sites, found ${found.length}`);
  const unnamed = found.filter((f) => !f.code);
  assert.deepEqual(unnamed, [], '402 answers must carry a code (add one, or teach this audit)');
  const unmapped = found.filter((f) => !Object.hasOwn(CODE_REASON, f.code));
  assert.deepEqual(unmapped, [], 'add the new code to CODE_REASON in lib/paywall.js');
});

test('the audit sees the codes we know about', () => {
  const codes = new Set(find402Codes().map((f) => f.code));
  for (const c of ['subscribe', 'quota', 'pro_only', 'pro_required', 'pin_required', 'seat_limit', 'project_limit', 'log_limit']) {
    assert.ok(codes.has(c), `${c} should be found in the source`);
  }
});

test('the map only names real reasons, and each reason has copy', () => {
  for (const reason of Object.values(CODE_REASON)) assert.ok(REASONS.includes(reason), reason);
  for (const reason of REASONS) {
    const copy = paywallCopy({ reason, feature: 'monitors', signedIn: true });
    assert.ok(copy.title && copy.body && copy.actions.length, reason);
    assert.ok(copy.actions.some((a) => a.kind === 'primary'), `${reason} has a primary action`);
  }
});

// ---- status + code -> reason ---------------------------------------------

test('reasonFor maps statuses and codes, and ignores answers that are not a wall', () => {
  assert.equal(reasonFor(401, 'sign_in'), 'sign_in');
  assert.equal(reasonFor(401, 'bad_token'), null, 'a 401 that is not about signing in');
  assert.equal(reasonFor(402, 'subscribe'), 'subscribe');
  assert.equal(reasonFor(402, 'quota'), 'quota');
  assert.equal(reasonFor(402, 'pro_required'), 'pro_only');
  assert.equal(reasonFor(402, 'pin_required'), 'pro_only');
  assert.equal(reasonFor(402, 'seat_limit'), 'seat_limit');
  assert.equal(reasonFor(402, 'project_limit'), 'limit');
  assert.equal(reasonFor(402, 'log_limit'), 'limit');
  assert.equal(reasonFor(402, 'something_new'), 'subscribe', 'an unknown 402 still means payment needed');
  assert.equal(reasonFor(403, 'forbidden'), null);
  assert.equal(reasonFor(429, 'quota'), null, 'a rate limit is not a paywall');
  assert.equal(reasonFor(200, undefined), null);
  // Draining, low disk and a failed plan lookup answer 503: try again later, never a paywall.
  for (const code of ['draining', 'disk', 'accounts_unavailable', undefined]) {
    assert.equal(reasonFor(503, code), null, `503 ${code}`);
    assert.equal(paywallFor({ status: 503, code, path: '/api/extract' }), null, `503 ${code}`);
  }
});

test('the rate limiter answers a drain or a full disk with 503, not 402', () => {
  const src = readFileSync(join(ROOT, 'lib', 'rate-limit.js'), 'utf8');
  assert.match(src, /unavailable \? 503 : 429/);
  assert.ok(!/\b402\b/.test(src.replace(/\/\/.*$/gm, '')), 'rate-limit.js never answers 402');
  assert.ok(!find402Codes().some((f) => f.file === 'lib/rate-limit.js' || f.file.startsWith('lib/ops/')));
});

test('paths pick the feature, and a plain re-read is not a capture upsell', () => {
  assert.equal(featureForPath('/api/monitors'), 'monitors');
  assert.equal(featureForPath('/api/compete/groups'), 'compete');
  assert.equal(featureForPath('/api/timemachine/plan'), 'timemachine');
  assert.equal(featureForPath('/api/vault/deep/start'), 'deep');
  assert.equal(featureForPath('/api/workspaces/abc/invites'), 'workspace');
  assert.equal(featureForPath('/api/context/figma'), 'context');
  assert.equal(featureForPath('/api/extract'), 'run');
  assert.equal(featureForPath('/api/retheme/start'), 'retheme');
  assert.equal(featureForPath('/api/guard/repos'), 'guard');
  assert.equal(featureForPath('/api/intel/briefs'), 'intel');
  assert.equal(featureForPath(''), 'run');
  assert.equal(featureForPath('/api/debt/scan'), 'debt');
  assert.equal(featureForPath('/api/ds/manage'), 'docs');
  assert.equal(featureForPath('/api/vault/systems'), 'system');
  assert.equal(featureForPath('/api/vault/projects/1/robustness'), 'robustness');
  assert.equal(featureForPath('/api/vault/projects/1/assets'), 'assets');
  assert.match(paywallCopy({ reason: 'limit', feature: 'docs' }).body, /docs sites/);
  assert.deepEqual(paywallFor({ status: 402, code: 'pro_only', path: '/api/vault/projects/1/rerun' }), { reason: 'pro_only', feature: 'capture' });
  assert.deepEqual(paywallFor({ status: 402, code: 'quota', path: '/api/vault/projects/1/rerun' }), { reason: 'quota', feature: 'projects' });
  assert.equal(paywallFor({ status: 500, code: 'x', path: '/' }), null);
  for (const f of ['retheme', 'guard', 'intel', 'monitors', 'compete', 'timemachine', 'deep', 'context', 'workspace', 'capture', 'projects', 'changelog', 'agency', 'integrations', 'run']) {
    assert.ok(FEATURES[f], `copy for ${f}`);
    assert.ok(FEATURES[f].gets.length >= 3, `what you get for ${f}`);
  }
});

// ---- copy ----------------------------------------------------------------

test('copy is feature specific and consistent', () => {
  const sub = paywallCopy({ reason: 'subscribe', feature: 'monitors' });
  assert.equal(sub.title, 'Monitoring is part of Pro');
  assert.deepEqual(sub.actions.map((a) => a.id), ['subscribe', 'close']);
  assert.ok(sub.gets.length >= 3);
  assert.match(sub.cli, /npx designlang/);

  assert.match(paywallCopy({ reason: 'subscribe', feature: 'run' }).title, /3 free runs/);
  assert.equal(paywallCopy({ reason: 'pro_only', feature: 'deep' }).title, 'Deep Crawl is part of Pro');
  assert.equal(paywallCopy({ reason: 'subscribe', feature: 'retheme' }).title, 'Re-theming your app is part of Pro');
  assert.equal(paywallCopy({ reason: 'subscribe', feature: 'guard' }).title, 'Brand Guard is part of Pro');
  assert.match(paywallCopy({ reason: 'subscribe', feature: 'intel' }).gets[0], /5 competitors/);
  assert.match(paywallCopy({ reason: 'quota', resetOn: '1 Dec' }).body, /1 Dec/);
  assert.deepEqual(paywallCopy({ reason: 'quota' }).actions.map((a) => a.id), ['usage', 'close']);

  const seats = paywallCopy({ reason: 'seat_limit', feature: 'monitors' });
  assert.equal(seats.feature, 'workspace', 'seat limits are always about the workspace');
  assert.equal(seats.actions[0].id, 'plans');
  assert.equal(seats.cli, null);
  assert.match(paywallCopy({ reason: 'limit', feature: 'changelog' }).title, /changelogs/);
});

test('someone who is signed out is only ever asked to sign in', () => {
  for (const reason of REASONS) {
    const c = paywallCopy({ reason, feature: 'monitors', signedIn: false });
    assert.equal(c.reason, 'sign_in');
    assert.deepEqual(c.actions.map((a) => a.id), ['sign_in_google', 'sign_in_github']);
  }
});

test('copy stays calm: no exclamation marks or urgency words', () => {
  for (const reason of REASONS) for (const feature of Object.keys(FEATURES)) {
    const c = paywallCopy({ reason, feature });
    const text = [c.title, c.body, ...c.gets, ...c.actions.map((a) => a.label)].join(' ');
    assert.doesNotMatch(text, /!|\bhurry\b|\blast chance\b|\bonly today\b|\bdon't miss\b/i, `${reason}/${feature}`);
  }
});
