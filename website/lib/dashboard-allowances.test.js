import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowancesView, recentChecks, recentRethemes } from './dashboard/allowances.js';
import { creditsView } from './dashboard/summary.js';

test('allowances: the plan’s monthly job limits plus credits', () => {
  const credits = creditsView({ plan: 'pro', monthly: true, credits_used: 58, credits_limit: 200 });
  const a = allowancesView({ plan: 'pro', rethemesUsed: 2, prChecks: { used: 142, limit: 300 }, competitors: 3, credits });
  assert.deepEqual(a.map((m) => [m.key, m.used, m.limit, m.left]), [
    ['rethemes', 2, 5, 3], ['prChecks', 142, 300, 158], ['competitors', 3, 5, 2], ['credits', 58, 200, 142],
  ]);
  assert.equal(a[1].pct, 47);
  assert.ok(a.every((m) => m.included));
});

test('allowances on Free: the jobs are not included, free runs are', () => {
  const credits = creditsView({ plan: 'free', monthly: false, credits_used: 1, credits_limit: 3 });
  const a = allowancesView({ plan: 'free', credits });
  assert.deepEqual(a.map((m) => m.included), [false, false, false, true]);
  assert.equal(a[3].label, 'Free runs');
  assert.equal(allowancesView({ plan: 'nope' })[0].limit, 0);
  assert.equal(allowancesView({ plan: 'team', rethemesUsed: 99 })[0].pct, 100, 'never past full');
});

test('the post-checkout welcome names the plan and three places to start', async () => {
  const { welcomeContent } = await import('./dashboard/welcome.js');
  const w = welcomeContent('pro');
  assert.equal(w.title, 'Welcome to Pro');
  assert.ok(w.includes.some((x) => /5 re-theme pull requests/.test(x)));
  assert.ok(w.includes.some((x) => /300 pull request checks/.test(x)));
  assert.deepEqual(w.actions.map((a) => a.job), ['retheme', 'guard', 'intel']);
  assert.ok(w.actions.every((a) => a.href && a.label));
  assert.equal(welcomeContent('team').title, 'Welcome to Team');
  assert.equal(welcomeContent('free'), null);
  assert.equal(welcomeContent('<script>'), null);
});

test('recent re-themes and checks are shaped for the overview', () => {
  const r = recentRethemes([{ source_host: 'linear.app', repo: 'a/b', pr_number: 4, pr_url: 'https://x', status: 'open', brand_score: 91.4, created_at: '2026-11-01' }]);
  assert.equal(r[0].title, 'Re-theme to linear.app');
  assert.equal(r[0].score, 91);
  assert.deepEqual(recentRethemes(null), []);
  const c = recentChecks([{ repo: 'a/b', pr_number: 7, conclusion: 'failure', score: 62, flagged: 4, created_at: 'x' }, { repo: 'a/b', pr_number: 8, conclusion: 'success', score: 98, flagged: 0 }]);
  assert.deepEqual(c.map((x) => [x.verdict, x.tone, x.number]), [['Blocked', 'bad', 7], ['On brand', 'ok', 8]]);
});
