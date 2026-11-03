import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  analyzeSheets, parseCss, specificity, scoreStats, gradeFor, emptyStats, applyEffect,
  findStyles, collectUrl, formatText, formatMarkdown, formatJson, clusterColors, clusterLengths,
} from '../src/debt/index.js';
import { runDebt } from '../src/debt/cli.js';
import { readDeclaration } from '../src/debt/values.js';

const CSS = `
:root { --brand: #7c3aed; --space-2: 8px; --unused: #000; --radius-md: 8px; }
.a { color: #777; background: #7c3aed; padding: 8px 17px; border-radius: 8px; font-size: 14px; font-family: Inter, sans-serif; }
.b { color: #787878; background: #7c3aed; padding: 9px; border-radius: 7px; font-size: 15px; font-family: "Inter", system-ui; }
.c { color: #757575; padding: var(--space-2); margin: 16px; border-radius: var(--radius-md); color: #fff !important; }
#x .y .z .w { color: #ddd; padding: 17px; }
`;

describe('debt css reader', () => {
  it('reads rules, nesting, at-rule context and !important', () => {
    const { rules, decls } = parseCss('.a, b.c:hover { color: red !important; &:focus { outline: 1px solid blue } } @media (min-width: 1px) { .y { margin: 0 auto; background: url("a;b{.png") } }');
    assert.deepEqual(rules.map((r) => r.selectors), [['.a', 'b.c:hover'], ['.a:focus'], ['.y']]);
    assert.equal(rules[0].important, 1);
    assert.match(rules[2].context, /@media/);
    assert.ok(decls.some((d) => d.prop === 'background' && d.value.includes('a;b{.png')));
  });

  it('ignores @font-face and @keyframes declarations', () => {
    const { decls } = parseCss('@font-face { font-family: X; src: url(a) } @keyframes k { from { color: red } to { color: blue } }');
    assert.ok(decls.every((d) => d.opaque));
  });

  it('computes specificity with :is, :not and :where', () => {
    assert.deepEqual(specificity('#a .b:not(.c, #d) > li::before'), [2, 1, 2]);
    assert.deepEqual(specificity(':where(#a) p'), [0, 0, 1]);
    assert.deepEqual(specificity('a[href]:hover'), [0, 2, 1]);
  });

  it('reads scss and less variables as tokens', () => {
    const { decls } = parseCss('$gap: 4px;\n// note\n.a { padding: $gap; }', { lang: 'scss' });
    assert.ok(decls.some((d) => d.prop === '$gap'));
    const [lit] = readDeclaration('padding', '$gap');
    assert.equal(lit.token, true);
  });
});

describe('debt values', () => {
  it('counts var() as a token and literals as hardcoded', () => {
    assert.equal(readDeclaration('color', 'var(--x)')[0].token, true);
    const lit = readDeclaration('background', 'linear-gradient(#fff, #000)');
    assert.equal(lit.length, 2);
    assert.ok(lit.every((l) => !l.token));
    assert.deepEqual(readDeclaration('padding', '0 auto'), []);
    assert.deepEqual(readDeclaration('color', 'currentColor'), []);
  });
  it('converts rem and em to px and skips pills', () => {
    assert.equal(readDeclaration('padding', '1rem')[0].px, 16);
    assert.deepEqual(readDeclaration('border-radius', '9999px'), []);
  });
});

describe('debt clustering', () => {
  it('groups near colours by OKLab dE and keeps the most used', () => {
    const g = clusterColors([
      { key: '#777777', hex: '#777777', alpha: 1, count: 5 },
      { key: '#787878', hex: '#787878', alpha: 1, count: 2 },
      { key: '#ff0000', hex: '#ff0000', alpha: 1, count: 1 },
    ]);
    assert.equal(g.length, 2);
    assert.equal(g[0].rep.key, '#777777');
    assert.equal(g[0].members.length, 2);
  });
  it('groups lengths within the tolerance', () => {
    const g = clusterLengths([{ key: '16', px: 16, count: 9 }, { key: '15', px: 15, count: 1 }, { key: '24', px: 24, count: 3 }]);
    assert.deepEqual(g.map((x) => x.members.length), [2, 1]);
  });
});

describe('debt analysis', () => {
  const r = analyzeSheets([{ name: 't.css', text: CSS }]);

  it('scores, grades and projects', () => {
    assert.ok(r.score >= 0 && r.score <= 100);
    assert.equal(r.grade, gradeFor(r.score));
    assert.ok(r.projected.score > r.score);
  });
  it('counts tokenised and hardcoded values per category', () => {
    assert.equal(r.categories.color.tokenised, 0);
    assert.equal(r.categories.spacing.tokenised, 1);
    assert.equal(r.categories.radius.tokenised, 1);
    assert.ok(r.categories.color.hardcoded >= 7);
    assert.ok(r.categories.color.afterMerge < r.categories.color.distinct);
  });
  it('finds important and specificity hotspots', () => {
    assert.equal(r.specificity.important, 1);
    assert.equal(r.hotspots.important[0].selector, '.c');
    assert.equal(r.specificity.high, 1);
    assert.equal(r.hotspots.specificity[0].specificity, '1,3,0');
  });
  it('finds unused variables', () => {
    assert.deepEqual(r.variables.unused.map((v) => v.name).sort(), ['--brand', '--unused']);
  });
  it('proposes a ranked plan that merges the greys and reuses existing tokens', () => {
    const greys = r.plan.find((p) => p.id === 'merge-color-gray');
    assert.match(greys.title, /^Merge \d+ greys into \d+ tokens?$/);
    assert.ok(greys.to.length < greys.from.length);
    const gains = r.plan.map((p) => p.gain);
    assert.deepEqual(gains, [...gains].sort((a, b) => b - a));
    assert.ok(r.plan.some((p) => p.id === 'existing-spacing'));
    assert.deepEqual(r.plan.map((p) => p.rank), r.plan.map((_, i) => i + 1));
  });
  it('is deterministic', () => {
    assert.deepEqual(analyzeSheets([{ name: 't.css', text: CSS }]), r);
  });
  it('a tokenised stylesheet scores far better than a hardcoded one', () => {
    const clean = analyzeSheets([{ name: 'c.css', text: ':root{--c:#111;--s:8px} .a{color:var(--c);padding:var(--s);margin:var(--s)} .b{color:var(--c)}' }]);
    assert.ok(clean.score >= 90, `score ${clean.score}`);
    assert.equal(clean.grade, 'A');
    assert.ok(clean.score > r.score);
  });
  it('returns no score when there is nothing to score', () => {
    const e = analyzeSheets([{ name: 'e.css', text: '.a{display:block}' }]);
    assert.equal(e.score, null);
    assert.equal(e.grade, '–');
    assert.match(formatText(e), /nothing to score/);
  });
});

describe('debt score maths', () => {
  it('weights the parts and ignores variables when there are none', () => {
    const s = emptyStats();
    s.cats.color = { tokenised: 5, hardcoded: 5, distinct: 4, ideal: 4 };
    const a = scoreStats(s);
    assert.equal(a.parts.variables, null);
    assert.equal(a.score, Math.round((50 * 0.45 + 100 * 0.25 + 100 * 0.2) / 0.9));
  });
  it('applyEffect never goes below zero and does not mutate', () => {
    const s = emptyStats();
    s.cats.color = { tokenised: 0, hardcoded: 2, distinct: 2, ideal: 1 };
    const after = applyEffect(s, { type: 'tokenise', category: 'color', uses: 9, values: 9, groups: 9 });
    assert.equal(after.cats.color.hardcoded, 0);
    assert.equal(s.cats.color.hardcoded, 2);
  });
});

describe('debt output', () => {
  const r = analyzeSheets([{ name: 't.css', text: CSS }]);
  it('formats text, markdown and json', () => {
    assert.match(formatText(r, { target: 'x' }), /Consolidation plan/);
    assert.match(formatMarkdown(r), /### Consolidation plan/);
    const j = JSON.parse(formatJson(r));
    assert.equal(j.kind, 'designlang.debt');
    assert.equal('stats' in j, false);
  });
  it('escapes hostile selectors in markdown', () => {
    const bad = analyzeSheets([{ name: 'x.css', text: '.a<img src=x onerror=1>|b{color:#fff!important;padding:3px}' }]);
    assert.ok(!formatMarkdown(bad).includes('<img'));
  });
});

describe('debt sources', () => {
  const html = '<html><head><link rel="stylesheet" href="/a.css"><link rel=preload as=style href="b.css"><style>.s{color:#111}</style></head></html>';
  it('finds links and style blocks', () => {
    const f = findStyles(html);
    assert.deepEqual(f.links, ['/a.css', 'b.css']);
    assert.equal(f.styles.length, 1);
  });
  it('collects a url through an injected fetcher and honours the guard', async () => {
    const calls = [];
    const fetchText = async (u) => {
      calls.push(u);
      if (u === 'https://e.test/') return { ok: true, status: 200, url: 'https://e.test/', text: html };
      if (u.endsWith('/a.css')) return { ok: true, status: 200, url: u, text: '.a{color:#222} @import "c.css";' };
      if (u.endsWith('/c.css')) return { ok: true, status: 200, url: u, text: '.c{color:#333}' };
      return { ok: false, status: 404, url: u, text: '' };
    };
    const out = await collectUrl('https://e.test/', { fetchText, guard: async (u) => !u.endsWith('b.css') });
    assert.equal(out.sheets.length, 3);
    assert.deepEqual(out.skipped.map((s) => s.reason), ['blocked']);
    assert.ok(!calls.some((c) => c.endsWith('b.css')));
  });
  it('throws a plain error when the page cannot be read', async () => {
    await assert.rejects(collectUrl('https://e.test/', { fetchText: async () => ({ ok: false, status: 500, text: '' }) }), /HTTP 500/);
  });
});

describe('designlang debt cli', () => {
  it('scores a folder, honours --fail-under and prints json', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'debt-'));
    try {
      mkdirSync(join(dir, 'src'));
      writeFileSync(join(dir, 'src', 'a.css'), CSS);
      writeFileSync(join(dir, 'src', 'b.vue'), '<template><p/></template><style lang="scss">$g: 4px; .p { padding: $g; color: #123456; }</style>');
      const text = await runDebt([join(dir, 'src')], {});
      assert.match(text.output, /Score \d+\/100/);
      assert.equal(text.exitCode, 0);
      const failing = await runDebt([join(dir, 'src')], { failUnder: 99 });
      assert.equal(failing.exitCode, 1);
      const json = await runDebt([join(dir, 'src')], { format: 'json' });
      assert.equal(JSON.parse(json.output).kind, 'designlang.debt');
      await assert.rejects(runDebt([join(dir, 'nothing-here')], {}), /No CSS found/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
