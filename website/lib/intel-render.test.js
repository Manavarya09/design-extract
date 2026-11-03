// Snapshot tests for the Market Intel email and Slack messages. Snapshots
// live in lib/__snapshots__/intel/. After an intended change to the copy or
// layout, regenerate them with
//   UPDATE_SNAPSHOTS=1 node --test lib/intel-render.test.js
// and read the diff before committing.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBriefSlack, buildInstantSlack, renderBriefEmail, renderInstantEmail } from './intel/render.js';
import { finishBrief, planBrief, shotUrlFor } from './intel/brief.js';
import { writeLead } from './intel/copy.js';
import { weekFixture } from './intel/fixtures/week.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '__snapshots__', 'intel');
const SITE = 'https://designlang.app';
const SHOT = shotUrlFor('https://api.designlang.app', 'test-secret');
const NOW = new Date('2026-11-09T07:30:00Z');

function snap(name, value) {
  mkdirSync(DIR, { recursive: true });
  const file = join(DIR, name);
  if (process.env.UPDATE_SNAPSHOTS === '1' || !existsSync(file)) writeFileSync(file, value);
  assert.equal(value, readFileSync(file, 'utf8'), `${name} changed; run with UPDATE_SNAPSHOTS=1 if intended`);
}

async function brief(branding = null) {
  const fx = weekFixture();
  const plan = planBrief(fx);
  const copy = await writeLead(plan.lead, {});
  return finishBrief({ id: 'Sx3kQ9vB2mLp0aZcR7tY1w', watchlist: fx.watchlist, plan, copy, weekKey: '2026-W46', now: NOW, branding });
}

test('weekly brief email', async () => {
  const msg = renderBriefEmail({ brief: await brief(), siteUrl: SITE, shotUrl: SHOT, manageUrl: `${SITE}/intel`, unsubscribeUrl: 'https://api.designlang.app/api/intel/unsubscribe?w=wl-1&t=tok' });
  assert.match(msg.subject, /^Linear: raised Business/);
  snap('brief-email.html', msg.html);
  snap('brief-email.txt', `Subject: ${msg.subject}\n\n${msg.text}\n`);
});

test('weekly brief email, white-label for an agency', async () => {
  const msg = renderBriefEmail({ brief: await brief({ name: 'North Studio', logo: null, primary_color: '#0f3d3e', accent_color: '#e07a5f', footer: 'Prepared for Plane by North Studio', show_credit: false }), siteUrl: SITE, shotUrl: SHOT });
  assert.ok(!msg.html.includes('design<span'), 'no designlang wordmark');
  assert.ok(!msg.html.includes('Made with designlang'));
  assert.ok(msg.html.includes('#0f3d3e') && msg.html.includes('North Studio'));
  snap('brief-email-white-label.html', msg.html);
});

test('a quiet week', async () => {
  const fx = weekFixture();
  for (const c of fx.competitors) c.changesWeek = [];
  const plan = planBrief(fx);
  const b = finishBrief({ id: 'Qx3kQ9vB2mLp0aZcR7tY1w', watchlist: fx.watchlist, plan, copy: await writeLead(plan.lead, {}), weekKey: '2026-W46', now: NOW });
  const msg = renderBriefEmail({ brief: b, siteUrl: SITE });
  assert.equal(msg.subject, 'Your market was quiet this week');
  snap('brief-email-quiet.txt', msg.text + '\n');
});

test('weekly brief Slack message', async () => {
  const msg = buildBriefSlack({ brief: await brief(), siteUrl: SITE, shotUrl: SHOT });
  assert.ok(msg.blocks.length <= 50);
  assert.ok(msg.blocks.some((b) => b.accessory?.type === 'image'));
  snap('brief-slack.json', JSON.stringify(msg, null, 2) + '\n');
});

test('instant alert email and Slack message', async () => {
  const b = await brief();
  const lead = b.lead[0];
  const change = { id: lead.change_id, kind: lead.kind, category: lead.category, severity: lead.severity, confirmations: 2, shots: lead.shots };
  const args = { change, competitor: lead.competitor, what: lead.what, why: lead.why, siteUrl: SITE, profileUrl: `${SITE}/intel/competitor?id=comp-linear`, shotUrl: SHOT, manageUrl: `${SITE}/intel` };
  const mail = renderInstantEmail(args);
  snap('instant-email.html', mail.html);
  snap('instant-email.txt', `Subject: ${mail.subject}\n\n${mail.text}\n`);
  snap('instant-slack.json', JSON.stringify(buildInstantSlack(args), null, 2) + '\n');
});

test('text from a watched site cannot break out of Slack or HTML', async () => {
  const b = await brief();
  b.lead[0].what = 'Linear <!channel> said <script>alert(1)</script> & more';
  const html = renderBriefEmail({ brief: b, siteUrl: SITE }).html;
  assert.ok(!html.includes('<script>alert'));
  const slack = JSON.stringify(buildBriefSlack({ brief: b, siteUrl: SITE }));
  assert.ok(!slack.includes('<!channel>'));
});
