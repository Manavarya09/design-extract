import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSheets, parseCss, specificity, findStyles, HTML_LIMITS } from '../src/debt/index.js';
import { LIMITS } from '../src/debt/css.js';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('designlang debt binary', () => {
  it('prints json for --json and honours --fail-under', () => {
    const dir = mkdtempSync(join(tmpdir(), 'debt-bin-'));
    try {
      writeFileSync(join(dir, 'a.css'), '.a{color:#777;padding:9px}');
      const out = execFileSync(process.execPath, ['bin/design-extract.js', 'debt', join(dir, 'a.css'), '--json'], { encoding: 'utf8' });
      assert.equal(JSON.parse(out).kind, 'designlang.debt');
      const r = spawnSync(process.execPath, ['bin/design-extract.js', 'debt', join(dir, 'a.css'), '--fail-under', '99'], { encoding: 'utf8' });
      assert.equal(r.status, 1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

const time = (fn) => { const t = process.hrtime.bigint(); const out = fn(); return { out, ms: Number(process.hrtime.bigint() - t) / 1e6 }; };

describe('debt hostile input', () => {
  it('bounds nested "& &" selectors before building them', () => {
    let css = '.a{';
    for (let i = 0; i < 40; i++) css += '& &, & &{';
    css += 'color:red;' + '}'.repeat(41);
    const { out, ms } = time(() => parseCss(css));
    assert.ok(ms < 500, `took ${ms}ms`);
    assert.ok(out.rules.every((r) => r.selectors.every((s) => s.length <= LIMITS.selector)));
    assert.ok(out.rules.length < 200);
  });

  it('caps nesting depth', () => {
    const css = '.a{'.repeat(200) + 'color:red;' + '}'.repeat(200);
    const { out } = time(() => parseCss(css));
    assert.ok(out.rules.length <= LIMITS.depth);
  });

  it('caps total ampersand substitutions', () => {
    const css = `.a{${'&.b&.c&.d,'.repeat(40)}&.e{color:red}}`;
    const { out } = time(() => parseCss(`${'.p{'.repeat(8)}${css}${'}'.repeat(8)}`));
    assert.ok(out.rules.every((r) => r.selectors.every((s) => s.length <= LIMITS.selector)));
  });

  it('rates a 100 KB nested :is() selector quickly', () => {
    const sel = ':is('.repeat(20000) + 'a' + ')'.repeat(20000);
    assert.ok(sel.length > 100000);
    const { out, ms } = time(() => specificity(sel));
    assert.ok(ms < 100, `took ${ms}ms`);
    assert.deepEqual(out, [0, 0, 0]);
    const css = time(() => parseCss(`${sel}{color:red}`));
    assert.ok(css.ms < 100, `took ${css.ms}ms`);
    const mid = ':is('.repeat(500) + '.a' + ')'.repeat(500);
    assert.ok(time(() => specificity(mid)).ms < 100);
    assert.deepEqual(specificity(':is(.a, #b) .c'), [1, 1, 0]);
  });

  it('scans 50k unclosed <style and <link openers in linear time', () => {
    for (const opener of ['<style ', '<style>', '<link ', '<link rel=stylesheet href=x ']) {
      const html = opener.repeat(50000);
      const { out, ms } = time(() => findStyles(html));
      assert.ok(ms < 200, `${opener} took ${ms}ms`);
      assert.ok(out.styles.length <= HTML_LIMITS.styleBlocks);
      assert.ok(out.links.length <= HTML_LIMITS.tags);
    }
  });

  it('caps closed style blocks and link tags', () => {
    const closed = time(() => findStyles('<style>.a{color:red}</style>'.repeat(5000) + '<link rel=stylesheet href=/a.css>'.repeat(5000)));
    assert.ok(closed.ms < 300, `took ${closed.ms}ms`);
    assert.equal(closed.out.styles.length, HTML_LIMITS.styleBlocks);
    const links = findStyles('<link rel=stylesheet href=/a.css>'.repeat(5000));
    assert.equal(links.links.length, HTML_LIMITS.tags);
  });

  it('matches tags in mixed case', () => {
    const f = findStyles('<LINK REL="Stylesheet" HREF="/x.css"><STYLE>.a{color:#111}</STYLE>');
    assert.deepEqual(f.links, ['/x.css']);
    assert.equal(f.styles.length, 1);
  });

  it('truncates absurd declaration values', () => {
    const { ms } = time(() => analyzeSheets([{ name: 'x.css', text: `.a{color:${'rgb('.repeat(100000)}}` }]));
    assert.ok(ms < 1000, `took ${ms}ms`);
  });
});
