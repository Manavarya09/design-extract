import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BIN = resolve(fileURLToPath(new URL('../bin/design-extract.js', import.meta.url)));
const snap = {
  v: 1, url: 'https://example.com/',
  roles: { primary: '#635bff', fontBody: 'Inter', fontHeading: 'Inter', background: '#ffffff' },
  colors: [{ hex: '#ffffff', share: 0.6 }, { hex: '#635bff', share: 0.05 }],
  sizes: [14, 16, 24], spacing: { base: 4, scale: [4, 8] }, radii: [8],
};

test('designlang rebuild --from writes every file offline and honours the flags', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-rebuild-'));
  try {
    const input = join(dir, 'snap.json');
    writeFileSync(input, JSON.stringify(snap));
    const out = join(dir, 'out');
    const text = execFileSync('node', [BIN, 'rebuild', '--from', input, '-o', out, '--hue', '150', '--contrast', '5'], { encoding: 'utf8' });
    assert.match(text, /56\/56/);
    for (const f of ['tokens/system.dtcg.json', 'css/system.css', 'tailwind/theme.css', 'figma/variables.json', 'EXPLAIN.md', 'CONTRAST.md']) {
      assert.ok(existsSync(join(out, f)), f);
    }
    const sys = JSON.parse(readFileSync(join(out, 'system.json'), 'utf8'));
    assert.equal(sys.params.hue, 150);
    assert.equal(sys.params.contrast, 5);
    assert.ok(sys.matrix.light.filter((p) => p.group === 'text').every((p) => p.ratio >= 5));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('designlang rebuild --json prints the system and writes nothing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dl-rebuild-'));
  try {
    const input = join(dir, 'snap.json');
    writeFileSync(input, JSON.stringify(snap));
    const text = execFileSync('node', [BIN, 'rebuild', '--from', input, '--json'], { encoding: 'utf8', cwd: dir });
    assert.equal(JSON.parse(text).kind, 'designlang.system');
    assert.ok(!existsSync(join(dir, 'design-system-rebuild')));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('designlang rebuild without a URL or --from says so and fails', () => {
  assert.throws(() => execFileSync('node', [BIN, 'rebuild'], { encoding: 'utf8', stdio: 'pipe' }), /Give a URL/);
});
