import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { refineWithSmart, resolveSmartProviderConfig } from '../src/classifiers/smart.js';

describe('resolveSmartProviderConfig', () => {
  it('prefers Anthropic when present', () => {
    const config = resolveSmartProviderConfig({
      ANTHROPIC_API_KEY: 'anthropic-key',
      ATLASCLOUD_API_KEY: 'atlas-key',
      OPENAI_API_KEY: 'openai-key',
    });

    assert.deepEqual(config, {
      provider: 'anthropic',
      apiKey: 'anthropic-key',
      model: 'claude-haiku-4-5-20251001',
    });
  });

  it('resolves Atlas Cloud with default base URL and model', () => {
    const config = resolveSmartProviderConfig({
      ATLASCLOUD_API_KEY: 'atlas-key',
    });

    assert.deepEqual(config, {
      provider: 'atlascloud',
      apiKey: 'atlas-key',
      baseUrl: 'https://api.atlascloud.ai/v1',
      model: 'deepseek-ai/deepseek-v4-pro',
    });
  });

  it('accepts Atlas Cloud alias env vars', () => {
    const config = resolveSmartProviderConfig({
      ATLAS_CLOUD_API_KEY: 'atlas-key',
      ATLAS_CLOUD_API_BASE: 'https://atlas.example.com/v1/',
      ATLAS_CLOUD_MODEL: 'deepseek-ai/deepseek-v4-flash',
    });

    assert.deepEqual(config, {
      provider: 'atlascloud',
      apiKey: 'atlas-key',
      baseUrl: 'https://atlas.example.com/v1',
      model: 'deepseek-ai/deepseek-v4-flash',
    });
  });

  it('resolves OpenAI-compatible base URL overrides for OpenAI', () => {
    const config = resolveSmartProviderConfig({
      OPENAI_API_KEY: 'openai-key',
      OPENAI_BASE_URL: 'https://proxy.example.com/v1/',
      DESIGNLANG_MODEL: 'gpt-4.1-mini',
    });

    assert.deepEqual(config, {
      provider: 'openai',
      apiKey: 'openai-key',
      baseUrl: 'https://proxy.example.com/v1',
      model: 'gpt-4.1-mini',
    });
  });
});

describe('refineWithSmart', () => {
  it('returns a helpful reason when no provider is configured', async () => {
    const original = {
      ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
      ATLASCLOUD_API_KEY: process.env.ATLASCLOUD_API_KEY,
      ATLAS_CLOUD_API_KEY: process.env.ATLAS_CLOUD_API_KEY,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    };

    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.ATLASCLOUD_API_KEY;
    delete process.env.ATLAS_CLOUD_API_KEY;
    delete process.env.OPENAI_API_KEY;

    try {
      const result = await refineWithSmart({
        enabled: true,
        rawData: {},
        design: {},
        pageIntent: {},
        sectionRoles: {},
        materialLanguage: {},
        componentLibrary: {},
      });

      assert.equal(result.applied, false);
      assert.match(result.reason, /ATLASCLOUD_API_KEY/);
    } finally {
      for (const [key, value] of Object.entries(original)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
});

describe('refineWithSmart timeout', () => {
  it('gives up on a provider that never answers', async () => {
    const sockets = new Set();
    const server = http.createServer(() => { /* accept, never respond */ });
    server.on('connection', (s) => { sockets.add(s); s.on('close', () => sockets.delete(s)); });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const keys = ['ANTHROPIC_API_KEY', 'ATLASCLOUD_API_KEY', 'ATLAS_CLOUD_API_KEY',
      'OPENAI_API_KEY', 'OPENAI_API_BASE', 'OPENAI_BASE_URL', 'DESIGNLANG_SMART_TIMEOUT_MS'];
    const original = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
    for (const k of keys) delete process.env[k];
    process.env.OPENAI_API_KEY = 'openai-key';
    process.env.OPENAI_API_BASE = `http://127.0.0.1:${server.address().port}/v1`;
    process.env.DESIGNLANG_SMART_TIMEOUT_MS = '200';

    try {
      const result = await refineWithSmart({
        enabled: true,
        rawData: {},
        design: {},
        pageIntent: { needsSmart: true },
        sectionRoles: {},
        materialLanguage: null,
        componentLibrary: null,
      });

      assert.equal(result.applied, true);
      assert.equal(result.errors.length, 1);
      assert.match(result.errors[0], /^pageIntent: /);
    } finally {
      for (const [k, v] of Object.entries(original)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
      for (const s of sockets) s.destroy();
      server.close();
    }
  });
});
