// Request handling for the AI Design Assistant. Pure over injected deps (user
// lookup, store, credit claim, limiter, fetch, env) so it is testable without
// Next, Supabase or the network. The route files only wire real deps in.

import { buildFacts, createToolbox, previewVars } from './facts.js';
import { createAI, resolveProvider, aiConfigured, keyProvider, AIError } from '../ai/provider.js';
import { encryptKey, decryptKey, validKeyFormat, secretConfigured, maskKey } from './crypto.js';
import { sseEvent } from './sse.js';
import {
  MODELS, CREDITS, SYSTEM_PROMPT, GENERATE_ADDENDUM, MAX_MESSAGE_CHARS, RATE, HISTORY_MESSAGES,
  pickMode, compactHistory,
} from './config.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BODY_LIMIT = 16 * 1024;

const JSON_HEADERS = { 'content-type': 'application/json', 'cache-control': 'no-store' };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
const fail = (status, code, error, extra) => json({ error, code }, status, extra);

async function signedIn(request, deps) {
  const user = await deps.getUser(request);
  return user ? { user } : { response: fail(401, 'sign_in', 'Sign in to use the assistant.') };
}

async function readJson(request) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > BODY_LIMIT) return { response: fail(413, 'too_large', 'That request is too large.') };
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > BODY_LIMIT) return { response: fail(413, 'too_large', 'That request is too large.') };
    return { body: JSON.parse(text) };
  } catch {
    return { response: fail(400, 'bad_json', 'Invalid JSON body.') };
  }
}

function limited(deps, userId) {
  const m = deps.limiter.take(`ast-min:${userId}`, RATE.perMinute, 60_000);
  if (!m.allowed) return fail(429, 'rate_limited', 'You are sending messages too fast. Wait a few seconds.', { 'retry-after': String(m.retryAfter) });
  const h = deps.limiter.take(`ast-hr:${userId}`, RATE.perHour, 3_600_000);
  if (!h.allowed) return fail(429, 'rate_limited', 'Hourly message limit reached. Try again later.', { 'retry-after': String(h.retryAfter) });
  return null;
}

const VENDOR_NAME = { atlas: 'Atlas Cloud', openai: 'OpenAI', anthropic: 'Anthropic' };

// The user's own key if they saved one (OpenAI or Anthropic), else the
// server's provider, else null. { byo, provider, apiKey } | { unreadable } | null.
async function resolveKey(deps, userId) {
  const saved = await deps.store.getKey(userId);
  if (saved) {
    const key = decryptKey(saved.ciphertext, deps.env.ASSISTANT_KEY_SECRET, userId);
    // A saved key always runs on its own vendor; one we can't place is never
    // swapped for the server's key.
    const provider = key ? keyProvider(key) : null;
    return provider ? { byo: true, provider, apiKey: key } : { unreadable: true };
  }
  const sel = resolveProvider(deps.env);
  return sel ? { byo: false, provider: sel.name, apiKey: sel.apiKey } : null;
}

function upstreamError(kind, byo, provider) {
  if (kind === 'auth' || kind === 'quota') {
    const vendor = VENDOR_NAME[provider] || 'The AI provider';
    return byo
      ? fail(400, 'byok_invalid', kind === 'quota'
        ? `${vendor} says your account is out of credit. Add credit there or save a different key.`
        : `${vendor} rejected your API key. Check it in the key settings and save it again.`)
      : fail(503, 'assistant_unavailable', 'The assistant is unavailable right now. Try again soon.');
  }
  if (kind === 'rate') return fail(429, 'provider_busy', 'The AI provider is busy. Try again in a minute.', { 'retry-after': '30' });
  if (kind === 'overloaded') return fail(503, 'provider_busy', 'The AI provider is overloaded. Try again in a minute.');
  return fail(502, 'provider_error', 'The assistant could not answer that. Try again.');
}

// POST /api/assistant  { project, message, mode? }  -> text/event-stream
export async function handleChat(request, deps) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const b = await readJson(request);
  if (b.response) return b.response;

  const { project } = b.body || {};
  const message = typeof b.body?.message === 'string' ? b.body.message.trim() : '';
  if (!UUID.test(String(project))) return fail(400, 'bad_project', 'A project id is required.');
  if (!message) return fail(400, 'bad_message', 'Write a message first.');
  if (message.length > MAX_MESSAGE_CHARS) return fail(413, 'too_long', `Messages are limited to ${MAX_MESSAGE_CHARS} characters.`);

  const userId = s.user.id;
  const rate = limited(deps, userId);
  if (rate) return rate;

  let loaded;
  try { loaded = await deps.store.loadFacts(userId, project); } catch {
    return fail(503, 'unavailable', 'Could not load the project. Try again in a minute.');
  }
  if (!loaded) return fail(404, 'project_not_found', 'Project not found.');
  if (!loaded.snapshot) return fail(404, 'no_snapshot', 'This project has no snapshot yet. Read the site first.');

  const key = await resolveKey(deps, userId);
  if (!key) {
    return fail(409, 'byok_required', 'The assistant has no AI provider configured on this server. Add your own OpenAI or Anthropic API key to use it (it never spends credits).');
  }
  if (key.unreadable) return fail(409, 'byok_unreadable', 'Your saved key could not be read. Add it again in the key settings.');

  const mode = pickMode(message, b.body.mode);
  const model = MODELS[mode];
  const units = CREDITS[mode];

  let claim = null;
  if (!key.byo) {
    const c = await deps.claim(userId, units, project);
    if (!c.ok) {
      const error = c.code === 'subscribe' || c.code === 'quota' ? `${c.error} Or add your own OpenAI or Anthropic key to keep chatting for free.` : c.error;
      return fail(c.status, c.code, error);
    }
    claim = c.claim;
  }
  const refund = () => (claim ? deps.release(claim) : undefined);

  const facts = buildFacts({ snapshot: loaded.snapshot, bundle: loaded.bundle, snapshotId: loaded.snapshotId });
  const toolbox = createToolbox(facts, {
    listOthers: async () => (await deps.store.listProjects(userId)).filter((p) => p.id !== project),
    loadOther: async (pid) => {
      const other = await deps.store.loadFacts(userId, pid);
      return other?.snapshot ? buildFacts({ snapshot: other.snapshot, bundle: null }) : null;
    },
  });

  let history = [];
  try { history = compactHistory(await deps.store.recentMessages(userId, project, HISTORY_MESSAGES)); } catch { /* start fresh */ }

  const controller = new AbortController();
  request.signal?.addEventListener?.('abort', () => controller.abort());
  const ai = createAI({ name: key.provider, apiKey: key.apiKey, env: deps.env, fetch: deps.fetch, openaiClient: deps.openaiClient });
  let conversation;
  try {
    conversation = await ai.conversation({
      tier: model.tier,
      maxTokens: model.maxTokens,
      effort: model.effort,
      system: mode === 'generate' ? SYSTEM_PROMPT + GENERATE_ADDENDUM : SYSTEM_PROMPT,
      tools: toolbox.definitions,
      toolbox,
      messages: [...history, { role: 'user', content: message }],
      signal: controller.signal,
    });
  } catch (err) {
    await refund();
    const kind = err instanceof AIError ? err.kind : 'error';
    if (kind === 'aborted') return new Response(null, { status: 499 });
    if (kind === 'auth' || kind === 'bad_request') console.error('[assistant] upstream refused', err.status);
    return upstreamError(kind, key.byo, key.provider);
  }
  const modelId = conversation.model;

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller2) {
      const send = (obj) => { try { controller2.enqueue(encoder.encode(sseEvent(obj))); } catch { /* client went away */ } };
      send({ type: 'meta', mode, model: modelId, byo: key.byo, credits: key.byo ? 0 : units, ...(mode === 'generate' && { vars: previewVars(facts) }) });
      let delivered = false;
      let result = null;
      try {
        result = await conversation.run({
          emit: (ev) => { if (ev.type === 'text') delivered = true; send(ev); },
        });
      } catch (err) {
        if (!delivered) await refund();
        const kind = err?.upstream;
        send({ type: 'error', code: (kind === 'auth' || kind === 'quota') && key.byo ? 'byok_invalid' : 'provider_error', error: 'The assistant stopped before finishing. Try again.', refunded: !delivered && !!claim });
        console.error('[assistant] stream failed', kind || err?.message);
      }
      if (result?.text) {
        try {
          await deps.store.appendMessages([
            { project_id: project, user_id: userId, role: 'user', content: message.slice(0, 40000), mode, credits: 0, byo: key.byo },
            { project_id: project, user_id: userId, role: 'assistant', content: result.text.slice(0, 40000), model: modelId, mode, credits: key.byo ? 0 : units, byo: key.byo },
          ]);
        } catch (err) { console.error('[assistant] saving messages failed', err?.message); }
        send({
          type: 'done', mode, model: modelId, byo: key.byo, credits: key.byo ? 0 : units,
          used: claim?.used ?? null, limit: claim?.limit ?? null,
          usage: result.usage, costUsd: result.costUsd,
        });
      } else if (result && !delivered) {
        await refund();
        send({ type: 'error', code: 'empty', error: 'The assistant returned nothing. You were not charged.', refunded: !!claim });
      }
      try { controller2.close(); } catch { /* already closed */ }
    },
    cancel() { controller.abort(); },
  });

  return new Response(stream, {
    status: 200,
    headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' },
  });
}

// ── history ──────────────────────────────────────────────────

async function projectParam(request) {
  const project = new URL(request.url).searchParams.get('project') || '';
  return UUID.test(project) ? project : null;
}

// GET /api/assistant?project=<id>
export async function handleHistory(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const project = await projectParam(request);
  if (!project) return fail(400, 'bad_project', 'A project id is required.');
  try {
    const rows = await deps.store.listMessages(s.user.id, project, 100);
    // Preview variables so earlier generated components can be previewed again.
    let vars = [];
    try {
      const loaded = await deps.store.loadFacts(s.user.id, project);
      if (loaded?.snapshot) vars = previewVars(buildFacts({ snapshot: loaded.snapshot, bundle: loaded.bundle }));
    } catch { /* previews fall back to unstyled tokens */ }
    return json({ vars, messages: rows.map((m) => ({ id: m.id, role: m.role, content: m.content, mode: m.mode ?? null, createdAt: m.created_at })) });
  } catch {
    return fail(503, 'unavailable', 'Could not load the conversation. Try again in a minute.');
  }
}

// DELETE /api/assistant?project=<id>
export async function handleClear(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  const project = await projectParam(request);
  if (!project) return fail(400, 'bad_project', 'A project id is required.');
  try {
    await deps.store.clearMessages(s.user.id, project);
    return json({ cleared: true });
  } catch {
    return fail(503, 'unavailable', 'Could not clear the conversation. Try again in a minute.');
  }
}

// ── keys ─────────────────────────────────────────────────────

// The masked saved key, with its vendor prefix when the record can be read.
function savedMask(saved, deps, userId) {
  const key = decryptKey(saved.ciphertext, deps.env.ASSISTANT_KEY_SECRET, userId);
  return key ? maskKey(key) : `sk-…${saved.hint}`;
}

// GET /api/assistant/key: what is available. Never returns a key.
export async function handleKeyStatus(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  try {
    const [saved, credits] = await Promise.all([deps.store.getKey(s.user.id), deps.store.creditStatus(s.user.id)]);
    return json({
      serverKey: aiConfigured(deps.env),
      canSaveKey: secretConfigured(deps.env.ASSISTANT_KEY_SECRET),
      savedKey: saved ? savedMask(saved, deps, s.user.id) : null,
      costs: CREDITS,
      credits: credits ? { used: credits.credits_used, limit: credits.credits_limit, plan: credits.plan } : null,
    });
  } catch {
    return fail(503, 'unavailable', 'Could not load assistant settings. Try again in a minute.');
  }
}

// POST /api/assistant/key  { key }
export async function handleKeySave(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  if (!secretConfigured(deps.env.ASSISTANT_KEY_SECRET)) {
    return fail(503, 'byok_unavailable', 'Saving your own key is not set up on this server.');
  }
  const b = await readJson(request);
  if (b.response) return b.response;
  const key = typeof b.body?.key === 'string' ? b.body.key.trim() : '';
  if (!validKeyFormat(key)) return fail(400, 'bad_key', 'That does not look like an OpenAI or Anthropic API key (it starts with sk- or sk-ant-).');
  const rate = deps.limiter.take(`ast-key:${s.user.id}`, 10, 3_600_000);
  if (!rate.allowed) return fail(429, 'rate_limited', 'Too many key changes. Try again later.', { 'retry-after': String(rate.retryAfter) });
  try {
    const ciphertext = encryptKey(key, deps.env.ASSISTANT_KEY_SECRET, s.user.id);
    await deps.store.setKey(s.user.id, ciphertext, key.slice(-4));
    return json({ saved: true, savedKey: maskKey(key) });
  } catch {
    return fail(503, 'unavailable', 'Could not save the key. Try again in a minute.');
  }
}

// DELETE /api/assistant/key
export async function handleKeyDelete(request, deps) {
  const s = await signedIn(request, deps);
  if (s.response) return s.response;
  try {
    await deps.store.deleteKey(s.user.id);
    return json({ removed: true });
  } catch {
    return fail(503, 'unavailable', 'Could not remove the key. Try again in a minute.');
  }
}
