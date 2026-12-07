import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  checkSource, fixSource, applyFixes, unifiedDiff, deltaE, parseColor,
  sanitizeSnapshot, systemFromBrand, systemFromDtcg, loadSystem, parseCssVars, exportSystem, sanitizeSystem,
  formatGithub, formatText, formatMarkdown, mergeResults, stripControl,
} from '../src/check/index.js';
import { scan, LIMITS } from '../src/check/scan.js';
import { runCheck, expandPaths } from '../src/check/cli.js';

const snapshot = {
  v: 1,
  url: 'https://example.com',
  capturedAt: '2026-11-01T00:00:00Z',
  roles: { primary: '#635bff', secondary: '#0a2540', accent: '#00d4ff', text: '#1a1f36', background: '#ffffff', fontBody: 'Inter' },
  colors: [{ hex: '#635bff', share: 0.2, count: 40 }, { hex: '#425466', share: 0.1, count: 20 }],
  fonts: [{ family: 'Inter', share: 0.8 }],
  sizes: [12, 14, 16, 20, 32],
  spacing: { base: 4, scale: [4, 8, 12, 16, 24, 32] },
  radii: [4, 8, 16],
  motion: { durations: [150, 300], easings: ['ease-out'] },
};
const cssVars = `:root {
  --color-primary: #635bff; --color-secondary: #0a2540; --color-accent: #00d4ff;
  --color-bg: #ffffff; --color-text: #1a1f36;
  --font-body: 'Inter', sans-serif;
  --spacing-8: 8px; --spacing-16: 16px; --radius-md: 8px; --font-size-16: 16px; --duration-fast: 150ms;
  /* Original Site Variables */
  --color-primary: #ff0000;
}`;
const system = systemFromBrand(sanitizeSnapshot(snapshot), { cssVars });

const rules = (r) => r.violations.map((v) => v.rule);

describe('colour maths', () => {
  it('parses hex, rgb, hsl and names', () => {
    assert.equal(parseColor('#fff').hex, '#ffffff');
    assert.equal(parseColor('rgb(99, 91, 255)').hex, '#635bff');
    assert.equal(parseColor('rgba(0 0 0 / 50%)').alpha, 0.5);
    assert.equal(parseColor('hsl(0, 100%, 50%)').hex, '#ff0000');
    assert.equal(parseColor('red').hex, '#ff0000');
    assert.equal(parseColor('transparent'), null);
    assert.equal(parseColor('var(--x)'), null);
  });
  it('measures OKLab distance', () => {
    assert.equal(deltaE('#635bff', '#635bff'), 0);
    assert.ok(deltaE('#635bff', '#6a5cf5') < 3);
    assert.ok(deltaE('#635bff', '#ff0000') > 30);
  });
});

describe('system', () => {
  it('ignores the site-owned variable block and keeps the first definition', () => {
    const vars = parseCssVars(cssVars);
    const primaries = vars.filter((v) => v.name === '--color-primary');
    assert.equal(primaries.length, 1);
    assert.equal(primaries[0].value, '#635bff');
  });
  it('attaches variables only when they exist', () => {
    const bare = systemFromBrand(sanitizeSnapshot(snapshot));
    assert.equal(bare.colors.find((c) => c.role === 'primary').cssVar, null);
    assert.equal(system.colors.find((c) => c.role === 'primary').cssVar, '--color-primary');
  });
  it('loads a DTCG file, a CSS file and an exported system', () => {
    const dtcg = systemFromDtcg({ color: { brand: { $type: 'color', $value: '#112233' } }, radius: { md: { $type: 'dimension', $value: '8px' } } });
    assert.equal(dtcg.colors[0].hex, '#112233');
    assert.equal(dtcg.radii[0].px, 8);
    assert.equal(loadSystem(':root{--color-x:#abcdef}').colors[0].cssVar, '--color-x');
    const round = loadSystem(JSON.stringify(exportSystem(system)));
    assert.deepEqual(round.colors.map((c) => c.hex), system.colors.map((c) => c.hex));
    assert.equal(sanitizeSystem({ colors: [{ hex: 'javascript:alert(1)' }] }).colors.length, 0);
  });
});

describe('Brand Check on CSS', () => {
  const css = `
.btn {
  color: #635bff;
  background: #6a5cf5;
  border: 1px solid #ff0000;
  padding: 13px 16px;
  border-radius: 5px;
  font-family: 'Comic Sans MS', cursive;
  transition: all 0.45s ease;
  margin: var(--x);
  box-shadow: 0 1px 2px rgba(0,0,0,.2);
}
`;
  const r = checkSource(css, { path: 'a.css' }, system);
  it('classifies exact, near and off-palette colours', () => {
    const by = (rule) => r.violations.filter((v) => v.rule === rule);
    assert.equal(by('color/hardcoded-token')[0].severity, 'info');
    assert.equal(by('color/near-miss')[0].severity, 'warn');
    assert.equal(by('color/off-palette')[0].severity, 'error');
    assert.match(by('color/near-miss')[0].message, /dE/);
    assert.equal(by('color/near-miss')[0].suggestion.cssVar, '--color-primary');
  });
  it('flags fonts and off-scale durations, and skips var() and shadows', () => {
    assert.ok(rules(r).includes('font-family/off-system'));
    assert.ok(rules(r).includes('duration/off-scale'));
    assert.ok(!r.violations.some((v) => v.line === 10 || v.line === 11));
  });
  it('reports a position', () => {
    const v = r.violations.find((x) => x.rule === 'color/near-miss');
    assert.equal(v.line, 4);
    assert.equal(v.column, 15);
  });
  it('autofix swaps in the variable and a diff is produced', () => {
    const f = fixSource(css, { path: 'a.css' }, system);
    assert.match(f.fixed, /background: var\(--color-primary\)/);
    assert.match(f.fixed, /color: var\(--color-primary\)/);
    assert.match(f.fixed, /#ff0000/, 'off-palette values are not rewritten by default');
    assert.match(f.diff, /^--- a\/a\.css/m);
    assert.match(f.diff, /^\+  background: var\(--color-primary\);/m);
  });
  it('fixes with confidence far only when asked', () => {
    const far = applyFixes(css, r.violations, { upTo: 'far' });
    assert.match(far.text, /font-family: var\(--font-body\)/);
  });
  it('flags a contrast failure with a passing colour', () => {
    const c = checkSource('.a{color:#aaaaaa;background:#ffffff}', { path: 'a.css' }, system);
    const v = c.violations.find((x) => x.rule === 'contrast/aa');
    assert.ok(v);
    assert.ok(v.suggestion.ratio >= 4.5);
  });
});

describe('Brand Check on JSX, Tailwind and ignores', () => {
  it('reads style objects, className arbitrary values and styled templates', () => {
    const src = `
export const A = () => <div style={{ color: '#6a5cf5', padding: 20 }} className="bg-[#635bff] hover:text-[#6a5cf5] p-[20px] duration-[400ms]" />;
const B = styled.div\`
  margin-top: 20px;
\`;
`;
    const r = checkSource(src, { path: 'a.tsx' }, system);
    assert.ok(r.violations.filter((v) => v.rule === 'color/near-miss').length >= 2);
    assert.ok(r.violations.some((v) => v.rule === 'spacing/off-scale' && v.prop === 'padding'));
    assert.ok(r.violations.some((v) => v.rule === 'spacing/off-scale' && v.prop === 'p'));
    assert.ok(r.violations.some((v) => v.rule === 'spacing/off-scale' && v.prop === 'margin-top'));
    assert.ok(r.violations.some((v) => v.rule === 'duration/off-scale'));
    const f = fixSource(src, { path: 'a.tsx' }, system);
    assert.match(f.fixed, /className="bg-\[color:var\(--color-primary\)\] hover:text-\[color:var\(--color-primary\)\]/);
    assert.match(f.fixed, /color: 'var\(--color-primary\)'/);
  });
  it('uses theme classes when the Tailwind theme defines the colour', () => {
    const themed = systemFromBrand(sanitizeSnapshot(snapshot), { cssVars, tailwindTheme: '@theme { --color-primary: #635bff; }' });
    const f = fixSource('<div className="hover:bg-[#6a5cf5]" />', { path: 'a.jsx' }, themed);
    assert.match(f.fixed, /hover:bg-primary/);
  });
  it('does not flag transparent, currentColor, inherit, var(), url() or custom property definitions', () => {
    const css = `:root{--brand:#123456}
a{color:currentColor;background:transparent;border-color:inherit;fill:var(--c,#fff);background-image:url("data:image/svg+xml;utf8,<svg fill='#abcdef'/>")}`;
    assert.deepEqual(checkSource(css, { path: 'a.css' }, system).violations, []);
  });
  it('honours ignore comments, per category too', () => {
    const css = `/* designlang-ignore-next-line */\n.a{color:#123456}\n.b{color:#123456;padding:20px} /* designlang-ignore-line color */`;
    const r = checkSource(css, { path: 'a.css' }, system);
    assert.ok(!r.violations.some((v) => v.line === 2));
    assert.ok(!r.violations.some((v) => v.line === 3 && v.category === 'color'));
    assert.ok(r.violations.some((v) => v.line === 3 && v.category === 'spacing'));
    assert.deepEqual(checkSource('/* designlang-ignore-file */\n.a{color:#123456}', { path: 'a.css' }, system).violations, []);
  });
  it('honours the allowlist and severity overrides', () => {
    const css = '.a{color:#ff0000}';
    assert.deepEqual(checkSource(css, { path: 'a.css' }, system, { allow: ['#ff0000'] }).violations, []);
    assert.deepEqual(checkSource(css, { path: 'a.css' }, system, { severity: { color: 'off' } }).violations, []);
    assert.equal(checkSource(css, { path: 'a.css' }, system, { severity: { 'color/off-palette': 'warn' } }).violations[0].severity, 'warn');
  });
  it('treats partially transparent black and white as overlays', () => {
    assert.deepEqual(checkSource('.a{background:rgba(0,0,0,.5)}', { path: 'a.css' }, system).violations, []);
  });
});

describe('diff and annotations', () => {
  it('unifiedDiff is empty for no change and has hunks otherwise', () => {
    assert.equal(unifiedDiff('x.css', 'a\n', 'a\n'), '');
    assert.match(unifiedDiff('x.css', 'a\nb\n', 'a\nc\n'), /@@ -1,\d \+1,\d @@/);
  });
  it('emits GitHub annotations', () => {
    const r = checkSource('.a{color:#ff0000}', { path: 'a.css' }, system);
    const out = formatGithub(mergeResults([r]));
    assert.match(out, /^::error file=a\.css,line=1,col=\d+,title=color\/off-palette::/);
  });
});

describe('designlang check CLI module', () => {
  it('checks a directory against a CSS variables file and applies safe fixes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dl-check-'));
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'tokens.css'), cssVars);
    writeFileSync(join(dir, 'src', 'a.css'), '.a{color:#6a5cf5}\n');
    writeFileSync(join(dir, 'src', 'b.min.css'), '.a{color:#ff0000}');
    const cwd = process.cwd();
    process.chdir(dir);
    try {
      assert.deepEqual(expandPaths(['src']).map((p) => p.split('/').pop()), ['a.css']);
      assert.deepEqual(expandPaths(['src/**/*.css']).map((p) => p.split('/').pop()), ['a.css']);
      const dry = await runCheck(['src'], { tokens: 'tokens.css' });
      assert.equal(dry.exitCode, 0, 'a near miss is a warning, not an error');
      assert.match(dry.output, /color\/near-miss/);
      const strict = await runCheck(['src'], { tokens: 'tokens.css', failOn: 'warn' });
      assert.equal(strict.exitCode, 1);
      const patch = await runCheck(['src'], { tokens: 'tokens.css', diff: true });
      assert.match(patch.output, /\+\.a\{color:var\(--color-primary\)\}/);
      assert.equal(readFileSync(join(dir, 'src', 'a.css'), 'utf8'), '.a{color:#6a5cf5}\n', 'diff does not write');
      await runCheck(['src'], { tokens: 'tokens.css', fix: true });
      assert.equal(readFileSync(join(dir, 'src', 'a.css'), 'utf8'), '.a{color:var(--color-primary)}\n');
      await assert.rejects(runCheck(['src'], {}), /--tokens/);
    } finally {
      process.chdir(cwd);
    }
  });
});

describe('bounded cost on pathological input', () => {
  const N = 200 * 1024;
  const rep = (s) => s.repeat(Math.ceil(N / s.length)).slice(0, N);
  const cases = {
    'unterminated comments': rep('/* '),
    'unterminated html comments': rep('<!-- '),
    'unterminated var(': rep('var('),
    'nested url((': rep('url(('),
    'thousands of style attributes': rep('<p style="color:#123456"> '),
    'unclosed style=': rep('style="'),
    'one huge style attribute': `style="${'a'.repeat(N - 7)}`,
    'declarations with no end': rep('color:'),
    'padding with no end': rep('padding: 5px '),
    'unbalanced quotes': rep("font-family:'a"),
    'rgba( opener': rep('rgba('),
    'tailwind opener': rep('bg-['),
    'long variant chains': rep('hover:hover:hover:hover:hover:hover:hover:hover:hover:bg-[#123456] '),
    'tens of thousands of literals': rep('.a{color:#123456;padding:13px}\n'),
    'braces': rep('{'),
    'colons': rep('a:'),
    'long whitespace': `a${' '.repeat(N - 2)}:`,
    'deep parens': '('.repeat(N / 2) + ')'.repeat(N / 2),
  };
  for (const [name, src] of Object.entries(cases)) {
    it(`${name}: a 200KB input finishes under 500ms`, () => {
      assert.equal(src.length, N);
      for (const lang of ['css', 'js', 'markup']) {
        const t = performance.now();
        scan(src, { lang });
        assert.ok(performance.now() - t < 500, `scan ${lang}`);
      }
      const t = performance.now();
      checkSource(src, { path: 'x.tsx' }, system);
      assert.ok(performance.now() - t < 500, 'checkSource');
    });
  }

  it('caps literals and style attributes per input', () => {
    const many = scan(rep('.a{color:#123456;padding:13px}\n'), { lang: 'css' });
    assert.equal(many.literals.length, LIMITS.literals);
    assert.equal(many.capped, true);
    const attrs = scan(Array.from({ length: 2000 }, () => '<p style="color:#123456">').join(''), { lang: 'markup' });
    assert.equal(attrs.literals.length, LIMITS.styleAttrs);
    assert.equal(attrs.capped, true);
    assert.equal(checkSource(rep('.a{color:#123456}\n'), { path: 'a.css' }, system).truncated, true);
  });

  it('still pairs a colour and background inside one style attribute', () => {
    const r = checkSource('<p style="color:#aaaaaa;background:#ffffff">x</p><p style="color:#1a1f36;background:#ffffff">y</p>', { path: 'a.html' }, system);
    assert.equal(r.violations.filter((v) => v.rule === 'contrast/aa').length, 1);
  });
});

describe('terminal escape injection', () => {
  const ESC = '\u001b';
  const evil = `.a{font-family:"Evil${ESC}[2J${ESC}]0;pwned\u0007 \u009b31m ‮"}`;
  const bad = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f‪-‮]/;

  it('strips control characters from messages, JSON and every renderer', () => {
    const r = checkSource(evil, { path: `ev${ESC}[31mil.css` }, system);
    assert.ok(r.violations.length > 0);
    assert.doesNotMatch(r.path, bad);
    for (const v of r.violations) assert.doesNotMatch(JSON.stringify([v.message, v.found, v.prop, v.suggestion]).replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))), bad);
    const report = mergeResults([r]);
    for (const out of [formatText(report), formatMarkdown(report), formatGithub(report)]) {
      assert.doesNotMatch(out, bad);
    }
    // colour output adds its own sequences, but none from the input
    const painted = formatText(report, { color: true }).replace(/\u001b\[\d+m/g, '');
    assert.doesNotMatch(painted, bad);
    assert.equal(stripControl('a\tb\nc\r\u001b[0m'), 'a\tb\nc[0m');
    assert.equal(stripControl('x\r\ny', { keepCR: true }), 'x\r\ny');
  });

  it('the CLI json and diff output are clean too', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dl-esc-'));
    writeFileSync(join(dir, 'tokens.css'), cssVars);
    writeFileSync(join(dir, 'a.css'), `${evil}\n.b{color:#6a5cf5}\n`);
    const cwd = process.cwd();
    process.chdir(dir);
    try {
      const json = await runCheck(['a.css'], { tokens: 'tokens.css', format: 'json' });
      assert.doesNotMatch(json.output, bad);
      const diff = await runCheck(['a.css'], { tokens: 'tokens.css', diff: true });
      assert.doesNotMatch(diff.output, bad);
    } finally {
      process.chdir(cwd);
    }
  });
});
