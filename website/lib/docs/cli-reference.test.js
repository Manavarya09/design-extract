// The CLI reference generator: parsing on a synthetic commander chain, then
// against the real bin/design-extract.js, and a check that the committed JSON
// is current. Run: node --test lib/docs/cli-reference.test.js

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFlags, parseCliSource, usageLine, buildReference, render, BIN_PATH, OUT_PATH } from '../../scripts/gen-cli-reference.mjs';

test('parseFlags reads short, long, argument and negation', () => {
  assert.deepEqual(
    (({ short, long, arg, required, negated }) => ({ short, long, arg, required, negated }))(parseFlags('-o, --out <dir>')),
    { short: '-o', long: '--out', arg: 'dir', required: true, negated: false },
  );
  assert.equal(parseFlags('--no-consent').negated, true);
  assert.equal(parseFlags('--dark').arg, null);
  const v = parseFlags('--cookie <cookies...>');
  assert.equal(v.variadic, true);
  assert.equal(v.arg, 'cookies');
  assert.equal(parseFlags('--palette [n]').required, false);
});

const SAMPLE = `
program
  .name('x')
  .description('Root thing')
  .argument('<url>', 'the url')
  .option('-w, --width <px>', 'viewport width', parseInt, 1280)
  .option('--dark', 'dark mode ' +
    'and more')
  .option('--paper <size>', 'paper size', 'a4')
  .requiredOption('--key <k>', 'the key')
  .action(async (url, opts) => {
    // a chained call inside a body is indented deeper and must be ignored
      .option('--not-real', 'nope');
  });

program
  .command('diff <a> <b>')
  .description('Compare (two) sites, with "quotes" and a , comma')
  .alias('d')
  .option('-o, --out <dir>', 'output', './out')
  .action(() => {});

program
  .command('stats <urls...>')
  .description('Many')
  .option('--no-history', 'skip history')
  .action(() => {});
`;

test('parseCliSource splits root and commands and ignores action bodies', () => {
  const { root, commands } = parseCliSource(SAMPLE);
  assert.equal(root.arguments.length, 1);
  assert.equal(root.arguments[0].name, 'url');
  assert.deepEqual(root.options.map((o) => o.long), ['--width', '--dark', '--paper', '--key']);
  assert.equal(commands.length, 2);
  assert.deepEqual(commands.map((c) => c.name), ['diff', 'stats']);
});

test('defaults come from the parser form and the plain form', () => {
  const { root } = parseCliSource(SAMPLE);
  const by = Object.fromEntries(root.options.map((o) => [o.long, o]));
  assert.equal(by['--width'].default, 1280);
  assert.equal(by['--paper'].default, 'a4');
  assert.equal('default' in by['--dark'], false);
  assert.equal(by['--key'].mandatory, true);
});

test('string concatenation and punctuation in descriptions survive', () => {
  const { root, commands } = parseCliSource(SAMPLE);
  assert.equal(root.options.find((o) => o.long === '--dark').description, 'dark mode and more');
  assert.equal(commands[0].description, 'Compare (two) sites, with "quotes" and a , comma');
  assert.equal(commands[0].alias, 'd');
});

test('usage lines show required, optional and variadic arguments', () => {
  const { root, commands } = parseCliSource(SAMPLE);
  assert.equal(usageLine(root, true), 'designlang <url> [options]');
  assert.equal(usageLine(commands[0]), 'designlang diff <a> <b> [options]');
  assert.equal(usageLine(commands[1]), 'designlang stats <urls...> [options]');
});

test('a non-literal description is left empty, not evaluated', () => {
  const { commands } = parseCliSource("program\n  .command('x')\n  .description(process.exit(1))\n");
  assert.equal(commands[0].description, '');
});

test('the real CLI source parses, and nothing is dropped', () => {
  const src = readFileSync(BIN_PATH, 'utf8');
  const ref = buildReference(src, 'test');
  const declared = (src.match(/^ {2}\.(?:option|requiredOption)\(/gm) || []).length;
  const parsed = ref.root.options.length + ref.commands.reduce((n, c) => n + c.options.length, 0);
  assert.equal(parsed, declared);
  const declaredCommands = (src.match(/^ {2}\.command\(/gm) || []).length;
  assert.equal(ref.commands.length, declaredCommands);
  for (const c of [ref.root, ...ref.commands]) {
    assert.ok(c.description, `${c.name} has a description`);
    for (const o of c.options) assert.ok(o.long && o.description, `${c.name} ${o.flags} is complete`);
  }
  assert.ok(ref.commands.some((c) => c.name === 'verify'));
});

test('the committed lib/docs/cli-reference.json matches the CLI source', () => {
  assert.equal(readFileSync(OUT_PATH, 'utf8'), render(), 'run: node scripts/gen-cli-reference.mjs');
});
