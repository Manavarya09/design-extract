import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  systemsAllowed, cleanName, cleanParams, computeSystem, exportFiles, contentTypeFor, PARAM_KEYS,
} from './systems/core.js';
import { handleFigma } from './integrations/figma-api.js';
import { generateToken } from './context/token.js';
import { createLimiter } from './context/limiter.js';

const PROJECT = '10000000-0000-0000-0000-000000000001';
const SYSTEM = '30000000-0000-0000-0000-000000000001';
const SNAP = '20000000-0000-0000-0000-000000000001';

const snap = {
  v: 1, url: 'https://example.com/',
  roles: { primary: '#635bff', fontHeading: 'Inter', fontBody: 'Inter', background: '#ffffff' },
  colors: [{ hex: '#ffffff', share: 0.6 }, { hex: '#635bff', share: 0.05 }],
  sizes: [14, 16, 24], spacing: { base: 4, scale: [4, 8] }, radii: [8],
};

test('only paid plans may use the editor', () => {
  assert.equal(systemsAllowed({ plan: 'free' }), false);
  assert.equal(systemsAllowed(null), false);
  assert.equal(systemsAllowed({ plan: 'pro' }), true);
  assert.equal(systemsAllowed({ plan: 'agency' }), true);
});

test('names are trimmed, bounded and never empty', () => {
  assert.equal(cleanName('  Brand v2 \n'), 'Brand v2');
  assert.equal(cleanName('x'.repeat(200)).length, 80);
  assert.equal(cleanName('   '), 'Token system');
  assert.equal(cleanName(null, 'Keep'), 'Keep');
});

test('params keep the six settings, clamp them and drop everything else', () => {
  const p = cleanParams({ hue: 400, contrast: 50, curve: 1.2, brand: '#ABCDEF', evil: '<script>', __proto__: { x: 1 } });
  assert.deepEqual(Object.keys(p), PARAM_KEYS);
  assert.equal(p.hue, 40);
  assert.equal(p.contrast, 7);
  assert.equal(p.curve, 1.2);
  assert.equal(p.brand, '#abcdef');
  assert.ok(!('evil' in p));
  assert.deepEqual(cleanParams('nope'), cleanParams({}));
});

test('a saved system rebuilds identically from its params and snapshot copy', () => {
  const params = cleanParams({ hue: 150, contrast: 5 });
  const a = computeSystem(snap, params);
  const b = computeSystem(JSON.parse(JSON.stringify(snap)), params);
  assert.equal(JSON.stringify(a.system), JSON.stringify(b.system));
  assert.equal(a.summary.allPass, true);
  assert.equal(a.summary.light.total, a.system.matrix.light.length);
});

test('exports are served from the rebuilt system with the right types', () => {
  const files = exportFiles({ snapshot_data: snap, params: cleanParams({}), snapshot_id: SNAP });
  assert.ok(files['css/system.css'].includes('prefers-color-scheme: dark'));
  assert.ok(files['tailwind/theme.css'].includes('@theme'));
  assert.equal(JSON.parse(files['figma/plugin-payload.json']).snapshotId, SNAP);
  assert.equal(contentTypeFor('css/system.css'), 'text/css; charset=utf-8');
  assert.equal(contentTypeFor('tokens/system.dtcg.json'), 'application/json; charset=utf-8');
  assert.equal(contentTypeFor('EXPLAIN.md'), 'text/markdown; charset=utf-8');
});

function world({ follow = true, haveSystem = true } = {}) {
  const w = { used: 0 };
  const { token, hash } = generateToken();
  w.token = token;
  w.deps = {
    limiter: createLimiter(),
    store: {
      async useKey(h, units) {
        if (h !== hash) return { ok: false, reason: 'invalid' };
        w.used += units;
        return { ok: true, user_id: 'u1', project_id: PROJECT, snapshot_id: follow ? null : SNAP, follow_latest: follow };
      },
      async projectInfo() { return { name: 'Example', root_url: 'https://example.com' }; },
      async listSnapshots() { return []; },
      async listSystems() { return [{ id: SYSTEM, name: 'Brand', updated_at: 'now' }]; },
      async loadSystem({ projectId, systemId }) {
        return haveSystem && projectId === PROJECT && systemId === SYSTEM
          ? { snapshot_id: SNAP, snapshot_data: snap, params: cleanParams({}) } : null;
      },
    },
  };
  return w;
}
const get = (w, qs) => new Request(`https://api.example/api/context/figma${qs}`, { headers: { authorization: `Bearer ${w.token}` } });

test('figma endpoint: ?system= serves the plugin payload with light and dark modes', async () => {
  const w = world();
  const res = await handleFigma(get(w, `?system=${SYSTEM}`), w.deps);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.kind, 'designlang.figma');
  assert.deepEqual(body.modes, ['light', 'dark']);
  assert.ok(body.dtcg.semantic.color.bg.$value.startsWith('#'));
  assert.ok(body.dark['semantic.color.bg']);
  assert.equal(body.snapshotId, SNAP);
  assert.equal(w.used, 1);
});

test('figma endpoint: systems are listed for Pro keys, and refused to pinned keys', async () => {
  const w = world();
  const listed = await (await handleFigma(get(w, '?list=1'), w.deps)).json();
  assert.deepEqual(listed.systems.map((s) => s.name), ['Brand']);
  const pinned = world({ follow: false });
  assert.equal((await handleFigma(get(pinned, `?system=${SYSTEM}`), pinned.deps)).status, 402);
  assert.deepEqual((await (await handleFigma(get(pinned, '?list=1'), pinned.deps)).json()).systems, []);
});

test('figma endpoint: unknown systems and bad ids are refused', async () => {
  const w = world({ haveSystem: false });
  assert.equal((await handleFigma(get(w, `?system=${SYSTEM}`), w.deps)).status, 404);
  assert.equal((await handleFigma(get(w, '?system=nope'), w.deps)).status, 400);
});
