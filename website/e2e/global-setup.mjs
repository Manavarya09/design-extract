// Before the suite: the local stack must be up, then the seed resets every
// test user to its plan with no runs, so credit counts start from zero.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, BASE, SUPABASE_URL } from './helpers.mjs';

export default async function globalSetup() {
  const health = await fetch(`${BASE}/api/health`).catch(() => null);
  if (!health?.ok) throw new Error(`e2e: the app is not answering on ${BASE}. Start it first (see "npm run e2e" in package.json).`);
  const auth = await fetch(`${SUPABASE_URL}/auth/v1/health`).catch(() => null);
  if (!auth) throw new Error(`e2e: local Supabase is not answering on ${SUPABASE_URL}. Run "supabase start" in website/.`);
  execFileSync(process.execPath, [join(ROOT, 'scripts/e2e-seed.mjs')], { stdio: 'inherit', cwd: ROOT });
}
