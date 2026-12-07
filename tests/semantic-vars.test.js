import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractSemanticVars, resolveVar } from '../src/extractors/semantic-vars.js';

describe('extractSemanticVars', () => {
  it('maps shadcn triplets and resolves hsl(var()) wrappers', () => {
    const vars = {
      '--background': '0 0% 100%',
      '--foreground': '222.2 84% 4.9%',
      '--primary': '221.2 83.2% 53.3%',
      '--primary-foreground': '210 40% 98%',
      '--border': '214.3 31.8% 91.4%',
      '--ring': '221.2 83.2% 53.3%',
      '--radius': '0.5rem',
    };
    const r = extractSemanticVars(vars);
    assert.equal(r.roles.background.hex, '#ffffff');
    assert.equal(r.roles.primary.hex, r.roles.ring.hex);
    assert.ok(r.roles['primary-foreground']);
    assert.equal(r.scalars.radius.value, '0.5rem');
    assert.equal(r.coverage.systemLike, true);
  });

  it('follows alias chains and pairs dark values', () => {
    const vars = { '--blue-500': '#0066ff', '--color-primary': 'var(--blue-500)' };
    const dark = { '--color-primary': '#66a3ff' };
    const r = extractSemanticVars(vars, { dark });
    assert.equal(r.roles.primary.hex, '#0066ff');
    assert.equal(r.roles.primary.aliasOf, '--blue-500');
    assert.equal(r.roles.primary.dark, '#66a3ff');
    assert.equal(r.coverage.hasDarkPairs, true);
  });

  it('prefers the exact name and keeps the loser as an alternate', () => {
    const vars = { '--brand': '#ff0000', '--primary-500': '#00ff00' };
    const r = extractSemanticVars(vars);
    assert.equal(r.roles.primary.variable, '--brand');
    assert.equal(r.roles.primary.alternates[0].variable, '--primary-500');
  });

  it('survives cycles and unresolvable vars', () => {
    const vars = { '--a': 'var(--b)', '--b': 'var(--a)', '--color-primary': 'var(--missing)' };
    assert.equal(resolveVar('var(--a)', vars), null);
    assert.deepEqual(extractSemanticVars(vars).roles, {});
  });
});

describe('component-scoped variables', () => {
  it('does not promote button/input scoped names to global roles', () => {
    const r = extractSemanticVars({ '--hds-color-button-ui-bg': '#e8e9ff', '--hds-color-input-bg-popover': '#ffffff', '--hds-color-util-brand-600': '#533afd' });
    assert.equal(r.roles.background, undefined);
    assert.equal(r.roles.popover, undefined);
    assert.equal(r.roles.primary.hex, '#533afd');
  });
});
