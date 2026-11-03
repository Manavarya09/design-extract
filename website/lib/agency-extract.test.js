import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPage, scrubSecrets, secretsOf } from './agency/extract.js';

const basic = { host: 'example.com', kind: 'basic', secret: { username: 'alice', password: 'hunter2pw' } };

test('secrets are scrubbed from messages, including the base64 form', () => {
  const b64 = Buffer.from('alice:hunter2pw').toString('base64');
  const msg = `failed with alice:hunter2pw and Basic ${b64} (hunter2pw)`;
  const out = scrubSecrets(msg, secretsOf(basic));
  assert.ok(!/hunter2pw|alice|YWxpY2U/.test(out), out);
});

test('a failed read returns a scrubbed error and never throws', async () => {
  const r = await readPage({
    url: 'https://example.com/', record: basic,
    extractor: async () => { throw new Error('net::ERR 401 for alice:hunter2pw'); },
  });
  assert.ok(r.error);
  assert.ok(!JSON.stringify(r).includes('hunter2pw'));
});
