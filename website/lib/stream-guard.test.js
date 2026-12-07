import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardController } from './stream-guard.js';

test('writes after a cancel are dropped without throwing', () => {
  const sent = [];
  const out = guardController({ enqueue: (c) => sent.push(c), close() {} });
  out.enqueue('a');
  out.cancel();
  out.enqueue('b');
  assert.deepEqual(sent, ['a']);
  assert.equal(out.cancelled, true);
});

test('a throwing controller marks the stream cancelled instead of failing the run', () => {
  const out = guardController({ enqueue() { throw new TypeError('closed'); }, close() { throw new TypeError('closed'); } });
  assert.doesNotThrow(() => out.enqueue('x'));
  assert.equal(out.cancelled, true);
  assert.doesNotThrow(() => out.close());
});

test('a real stream keeps the producer running after the reader cancels', async () => {
  let finished = false;
  let out;
  const stream = new ReadableStream({
    async start(controller) {
      out = guardController(controller);
      await new Promise((r) => setTimeout(r, 20));
      out.enqueue('late');
      finished = true;
      out.close();
    },
    cancel() { out.cancel(); },
  });
  const reader = stream.getReader();
  await reader.cancel();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(finished, true);
});
