// Optional LLM fallback for low-confidence classifications. No SDK deps — we
// hit the Anthropic REST API or an OpenAI-compatible chat endpoint directly via
// global fetch. Runs only when the user passes --smart AND an API key is
// available in env. Silently no-ops otherwise so the core extractor stays
// zero-config.
//
// Consumers call `refineWithSmart({ pageIntent, sectionRoles, materialLanguage,
// componentLibrary }, digest)` — we only hit the network for fields where
// `needsSmart` is true.

const TASKS = {
  pageIntent: {
    system: 'You classify a web page into one of these types: landing, pricing, docs, blog, blog-post, product, about, dashboard, auth, legal, unknown. Return only a JSON object {"type":"...","confidence":0.xx,"why":"one sentence"}.',
  },
  materialLanguage: {
    system: 'You classify a website\'s visual material language. Choose one of: glassmorphism, neumorphism, flat, brutalist, skeuomorphic, material-you, soft-ui, mixed. Return only a JSON object {"label":"...","confidence":0.xx,"why":"one sentence"}.',
  },
  componentLibrary: {
    system: 'You identify which UI component library a website most likely uses. Choose from: shadcn/ui, radix-ui, headlessui, mui, chakra-ui, mantine, ant-design, bootstrap, heroui, tailwind-ui, vuetify, tailwindcss, unknown. Return only a JSON object {"library":"...","confidence":0.xx,"why":"one sentence"}.',
  },
};

function trimTrailingSlash(url) {
  return url ? url.replace(/\/+$/, '') : url;
}

export function resolveSmartProviderConfig(env = process.env) {
  if (env.ANTHROPIC_API_KEY) {
    return {
      provider: 'anthropic',
      apiKey: env.ANTHROPIC_API_KEY,
      model: env.DESIGNLANG_MODEL || 'claude-haiku-4-5-20251001',
    };
  }

  const atlasApiKey = env.ATLASCLOUD_API_KEY || env.ATLAS_CLOUD_API_KEY;
  if (atlasApiKey) {
    return {
      provider: 'atlascloud',
      apiKey: atlasApiKey,
      baseUrl: trimTrailingSlash(env.ATLASCLOUD_API_BASE || env.ATLAS_CLOUD_API_BASE || 'https://api.atlascloud.ai/v1'),
      model: env.DESIGNLANG_MODEL || env.ATLASCLOUD_MODEL || env.ATLAS_CLOUD_MODEL || 'deepseek-ai/deepseek-v4-pro',
    };
  }

  if (env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      apiKey: env.OPENAI_API_KEY,
      baseUrl: trimTrailingSlash(env.OPENAI_API_BASE || env.OPENAI_BASE_URL || 'https://api.openai.com/v1'),
      model: env.DESIGNLANG_MODEL || 'gpt-4o-mini',
    };
  }

  return null;
}

function buildDigest({ rawData, design, pageIntent }) {
  // A compact digest — URL, title, meta description, first 1000 chars of
  // visible text, top classes. Keep under ~3k tokens.
  const sections = (rawData?.light?.sections) || [];
  const text = sections.map(s => s.text || '').join('\n').slice(0, 1500);
  const metas = (rawData?.light?.stack?.metas || []).slice(0, 10)
    .map(m => `${m.name || ''}: ${(m.content || '').slice(0, 120)}`).join('\n');
  const classes = (rawData?.light?.stack?.classNameSample || []).slice(0, 60).join(' | ').slice(0, 1500);
  return [
    `URL: ${rawData?.url || ''}`,
    `TITLE: ${rawData?.title || ''}`,
    `PATH: ${pageIntent?.path || ''}`,
    `METAS:\n${metas}`,
    `SECTION ROLES: ${(design?.regions || []).map(r => r.role).join(',')}`,
    `TEXT SAMPLE:\n${text}`,
    `CLASS SAMPLE:\n${classes}`,
  ].join('\n\n');
}

// A provider that accepts the connection but never answers would hang the CLI
// forever, so every request gets a deadline. DESIGNLANG_SMART_TIMEOUT_MS overrides it.
const DEFAULT_SMART_TIMEOUT_MS = 60_000;

function smartTimeoutMs(env = process.env) {
  const ms = Number(env.DESIGNLANG_SMART_TIMEOUT_MS);
  return Number.isFinite(ms) && ms > 0 ? ms : DEFAULT_SMART_TIMEOUT_MS;
}

async function callAnthropic(config, system, user) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(smartTimeoutMs()),
    headers: {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 200,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error(`anthropic ${res.status}`);
  const json = await res.json();
  const text = (json.content || []).map(b => b.text || '').join('');
  return text;
}

async function callOpenAICompatible(config, system, user) {
  const res = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    signal: AbortSignal.timeout(smartTimeoutMs()),
    headers: {
      'authorization': `Bearer ${config.apiKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      max_tokens: 200,
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) throw new Error(`${config.provider} ${res.status}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content || '';
}

async function callLLM(config, system, user) {
  if (config.provider === 'anthropic') return callAnthropic(config, system, user);
  return callOpenAICompatible(config, system, user);
}

function parseJsonLoose(text) {
  try { return JSON.parse(text); } catch { /* try to find a JSON object */ }
  const m = text.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

export async function refineWithSmart({ enabled, rawData, design, pageIntent, sectionRoles, materialLanguage, componentLibrary }) {
  if (!enabled) return { applied: false, reason: 'disabled' };
  const providerConfig = resolveSmartProviderConfig();
  if (!providerConfig) {
    return { applied: false, reason: 'no API key (set OPENAI_API_KEY, ATLASCLOUD_API_KEY, or ANTHROPIC_API_KEY)' };
  }

  const digest = buildDigest({ rawData, design, pageIntent });
  const updates = {};
  const errors = [];

  const queue = [];
  if (pageIntent?.needsSmart) queue.push(['pageIntent', pageIntent]);
  if (materialLanguage && (materialLanguage.confidence || 0) < 0.55) queue.push(['materialLanguage', materialLanguage]);
  if (componentLibrary?.needsSmart) queue.push(['componentLibrary', componentLibrary]);

  for (const [task, current] of queue) {
    const spec = TASKS[task];
    if (!spec) continue;
    const user = `Digest:\n${digest}\n\nCurrent heuristic result:\n${JSON.stringify(current)}\n\nRespond with the requested JSON.`;
    try {
      const raw = await callLLM(providerConfig, spec.system, user);
      const parsed = parseJsonLoose(raw);
      if (parsed) updates[task] = { ...parsed, smart: true, provider: providerConfig.provider };
    } catch (e) {
      errors.push(`${task}: ${e.message}`);
    }
  }

  return { applied: true, provider: providerConfig.provider, updates, errors };
}
