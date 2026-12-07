import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launchChromium } from '../src/browser.js';
import {
  isSafeEdgeField, invalidValueFor, planFields, diffTokens, summarizeEdgeTokens, edgeCounts, edgeFiles, captureEdgeStates,
  judgeNotFound, notFoundProbes,
} from '../src/deep/edge-states.js';
import { buildDeepManifest } from '../src/deep/index.js';

// ---- pure ----

const field = (over = {}) => ({ tag: 'input', type: 'text', name: 'fullname', id: 'n', label: 'Full name', autocomplete: '', disabled: false, readOnly: false, visible: true, hasRules: true, form: 0, formAction: '/subscribe', formHasPassword: false, formHasCard: false, ...over });

test('ordinary fields are safe to focus and type into', () => {
  assert.equal(isSafeEdgeField(field()).ok, true);
  assert.equal(isSafeEdgeField(field({ type: 'email' })).ok, true);
});

test('passwords, cards, one-time codes and sign-in or payment forms are never touched', () => {
  const cases = [
    [{ type: 'password' }, /password/],
    [{ autocomplete: 'cc-number' }, /sensitive autocomplete/],
    [{ autocomplete: 'one-time-code' }, /sensitive autocomplete/],
    [{ name: 'card_number' }, /sensitive field name/],
    [{ label: 'Security code (CVC)' }, /sensitive field name/],
    [{ name: 'iban' }, /sensitive field name/],
    [{ formAction: '/login' }, /sign-in or payment/],
    [{ formAction: '/checkout/pay' }, /sign-in or payment/],
    [{ formAction: 'https://x.test/account/delete' }, /sign-in or payment/],
    [{ formHasPassword: true }, /password field/],
    [{ formHasCard: true }, /takes a card/],
    [{ visible: false }, /not visible/],
    [{ disabled: true }, /disabled/],
    [{ readOnly: true }, /read-only/],
    [{ type: 'file' }, /file field/],
    [{ type: 'hidden' }, /hidden field/],
  ];
  for (const [over, why] of cases) {
    const v = isSafeEdgeField(field(over));
    assert.equal(v.ok, false, JSON.stringify(over));
    assert.match(v.reason, why, JSON.stringify(over));
  }
  assert.equal(isSafeEdgeField(null).ok, false);
});

test('an invalid value is only guessed when the field says what it wants', () => {
  assert.equal(invalidValueFor(field({ type: 'email' })), 'not-an-email');
  assert.equal(invalidValueFor(field({ type: 'text', name: 'work_email' })), 'not-an-email');
  assert.equal(invalidValueFor(field({ type: 'url' })), 'not a url');
  assert.equal(invalidValueFor(field({ type: 'tel' })), 'abc');
  assert.equal(invalidValueFor(field({ type: 'number', min: '1' })), '0');
  assert.equal(invalidValueFor(field({ type: 'number', max: '10' })), '11');
  assert.equal(invalidValueFor(field({ type: 'number' })), 'e');
  assert.equal(invalidValueFor(field({ pattern: '[0-9]+' })), '~~~');
  assert.equal(invalidValueFor(field({ minLength: '3' })), 'a');
  assert.equal(invalidValueFor(field({ name: 'comment', label: 'Comment' })), null);
});

test('planFields keeps safe fields with rules and caps forms and fields', () => {
  const rows = [
    field({ name: 'a', label: 'a', form: 0 }),
    field({ name: 'b', label: 'b', form: 0, hasRules: false }),
    field({ name: 'c', label: 'c', form: 1, formAction: '/login' }),
    field({ name: 'd', label: 'd', form: 1 }),
    field({ name: 'e', label: 'e', form: 2 }),
    field({ name: 'f', label: 'f', form: 3 }),
  ];
  const { chosen, skipped } = planFields(rows, { maxForms: 3, maxFields: 8 });
  assert.deepEqual(chosen.map((f) => f.name), ['a', 'd', 'e']);
  const why = Object.fromEntries(skipped.map((s) => [s.label, s.reason]));
  assert.match(why.b, /no validation rules/);
  assert.match(why.c, /sign-in or payment/);
  assert.match(why.f, /form cap/);
  assert.equal(planFields(rows, { maxFields: 1 }).chosen.length, 1);
  assert.deepEqual(planFields(null), { chosen: [], skipped: [] });
});

const tok = (over = {}) => ({
  colors: { text: 'rgb(28, 31, 59)', background: 'rgb(255, 255, 255)', ...over.colors },
  type: { family: 'Inter', size: '16px', weight: '400', ...over.type },
  shape: { radius: '12px', opacity: '1', ...over.shape },
  icons: over.icons || [],
});

test('diffTokens lists what a state changes', () => {
  const d = diffTokens(tok(), tok({ colors: { text: 'rgb(125, 122, 153)' }, shape: { opacity: '0.5' } }));
  assert.deepEqual(d.map((x) => x.path).sort(), ['colors.text', 'shape.opacity']);
  assert.deepEqual(diffTokens(tok(), tok()), []);
  assert.deepEqual(diffTokens(null, tok()), []);
});

const edge = {
  notFound: { captured: true, parts: { page: tok(), heading: tok({ type: { size: '56px' }, icons: [{ id: 'svg:1' }] }) } },
  validation: { fields: [
    { label: 'Email', states: { invalid: tok({ colors: { border: 'rgb(217, 45, 74)' } }) }, message: { text: 'Enter a valid email', tokens: tok({ colors: { text: 'rgb(217, 45, 74)' }, icons: [{ id: 'svg:warn' }] }) }, shot: 'edge/validation-1.jpg' },
    { label: 'Native', states: {}, message: { native: 'Please fill out this field.' } },
  ] },
  loading: { groups: [{ selector: '.skeleton', tokens: tok() }], shot: 'edge/loading.jpg' },
  empty: [{ text: 'No projects yet', tokens: tok(), heading: tok(), shot: 'edge/empty-1.jpg' }],
  toasts: [{ text: 'Network error', tokens: tok({ colors: { background: 'rgb(28, 31, 59)' } }), shot: 'edge/toast-1.jpg' }],
  controls: { disabled: [{ kind: 'disabled', tokens: tok({ shape: { opacity: '0.5' } }) }], readonly: [{ kind: 'readonly', tokens: tok() }] },
};

test('edge tokens are gathered across states with who uses them', () => {
  const t = summarizeEdgeTokens(edge);
  const red = t.colors.find((c) => c.hex === '#d92d4a');
  assert.deepEqual(red.states, ['validation']);
  const white = t.colors.find((c) => c.hex === '#ffffff');
  assert.ok(white.states.includes('404') && white.states.includes('loading') && !white.states.includes('toast'));
  assert.equal(t.fonts[0].family, 'Inter');
  assert.deepEqual(t.icons.map((i) => i.id).sort(), ['svg:1', 'svg:warn']);
});

test('counts and files describe the gallery', () => {
  assert.deepEqual(edgeCounts(edge), { notFound: 1, validation: 2, loading: 1, empty: 1, toasts: 1, disabled: 1, readonly: 1 });
  assert.deepEqual(edgeFiles(edge).sort(), ['edge/empty-1.jpg', 'edge/loading.jpg', 'edge/toast-1.jpg', 'edge/validation-1.jpg']);
  assert.deepEqual(edgeCounts(null), { notFound: 0, validation: 0, loading: 0, empty: 0, toasts: 0, disabled: 0, readonly: 0 });
});

test('a probe that lands on a not-found page is judged by status, redirect and wording', () => {
  const at = (target, extra) => judgeNotFound({ target, finalUrl: target, status: 200, title: 'Home', heading: 'Welcome', text: '', ...extra });
  const t = 'https://x.test/designlang-404-abc';
  assert.deepEqual(at(t, { status: 404 }), { kind: 'http-404' });
  assert.deepEqual(at(t, { status: 503 }), { kind: 'error-page' });
  assert.deepEqual(at(t, { heading: "Sorry, that page cannot be found." }), { kind: 'soft-404' });
  // airbnb.com: every unknown path goes to /404, which answers 404.
  assert.deepEqual(at(t, { finalUrl: 'https://x.test/404', status: 404 }), { kind: 'http-404' });
  // vercel.com: a sign-in page; notion.so: the home page.
  assert.match(at(t, { finalUrl: 'https://x.test/login?next=%2Fdesignlang-404-abc' }).reason, /sign-in/);
  assert.match(at(t, { finalUrl: 'https://x.test/' }).reason, /home page/);
  // linear.app: the unknown path is taken for a workspace and shows a sign-in form.
  assert.match(at(t, { title: 'Linear', heading: 'Log in to Linear' }).reason, /sign-in/);
  assert.match(at(t, {}).reason, /normal page/);
  // A stray word is not a not-found page.
  assert.ok(at(t, { text: "Don't get left behind" }).reason);
});

test('404 probes try the root, then a few content sections', () => {
  assert.deepEqual(notFoundProbes('https://x.test/a/b?c', 'tok'), [
    'https://x.test/designlang-404-tok', 'https://x.test/docs/designlang-404-tok', 'https://x.test/help/designlang-404-tok', 'https://x.test/blog/designlang-404-tok',
  ]);
});

test('the manifest carries edgeStates and provenance beside the other captures', () => {
  const m = buildDeepManifest({ edge: { version: 1, url: 'https://x.test/', notFound: null }, provenance: { version: 1, tokens: [] }, errors: [] });
  assert.equal(m.edgeStates.url, 'https://x.test/');
  assert.deepEqual(m.provenance.tokens, []);
  assert.equal(m.responsive, undefined);
});

// ---- browser (skipped when no Chromium is installed) ----

let server;
let url;
let hits = [];
let out;
let canRun = false;

const html = readFileSync(new URL('./fixtures/edge/site.html', import.meta.url));
const notFoundPage = '<!doctype html><html><head><title>Not found</title><style>body{font:16px Inter,sans-serif;background:#f3f1ff;color:#1c1f3b;padding:48px}h1{font-size:56px;color:#6c47ff}a{display:inline-block;padding:10px 20px;border-radius:999px;background:#c8f169;color:#1c1f3b}</style></head><body><div class="govuk-cookie-banner" role="region" aria-label="Cookies on Example"><h2>Cookies on Example</h2><p>We use some essential cookies.</p></div><main><svg viewBox="0 0 24 24" width="48" height="48"><path d="M2 2h20v20z"/></svg><h1>Page not found</h1><p>We could not find what you were looking for.</p><a href="/">Back to home</a></main></body></html>';

before(async () => {
  try {
    const b = await launchChromium({ headless: true });
    await b.close();
    canRun = true;
  } catch { canRun = false; }
  server = http.createServer((req, res) => {
    hits.push(`${req.method} ${req.url}`);
    if (req.method !== 'GET') { res.writeHead(200); res.end('posted'); return; }
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); return; }
    if (req.url.startsWith('/api/items')) {
      setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }); res.end('["one","two"]'); }, 150);
      return;
    }
    res.writeHead(404, { 'content-type': 'text/html' });
    res.end(notFoundPage);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}/`;
  out = mkdtempSync(join(tmpdir(), 'dl-edge-test-'));
});

after(() => {
  server?.close();
  if (out) rmSync(out, { recursive: true, force: true });
});

test('edge capture reads the states and never posts, even when the page tries to', { timeout: 120_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  hits = [];
  const r = await captureEdgeStates(url, { outDir: out });
  assert.deepEqual(r.errors, []);

  // No request other than a GET reached the server, and the page's own attempts were stopped.
  assert.ok(hits.length > 0);
  assert.ok(hits.every((h) => h.startsWith('GET ')), hits.join(', '));
  assert.ok(!hits.some((h) => /should-never-happen|decoy-save|subscribe|login|on-unload/.test(h)), hits.join(', '));
  assert.ok(r.usage.blockedRequests + r.usage.writesBlocked >= 1, 'the decoy POST was stopped, in the page or by the network layer');
  assert.ok(r.usage.submitsBlocked + r.usage.writesBlocked >= 2, 'the decoy POST and requestSubmit were both stopped in the page');

  // 404
  assert.equal(r.notFound.captured, true);
  assert.equal(r.notFound.status, 404);
  assert.equal(r.notFound.kind, 'http-404');
  assert.equal(r.notFound.heading, 'Page not found');
  assert.equal(r.notFound.parts.heading.colors.text, 'rgb(108, 71, 255)');
  assert.equal(r.notFound.parts.heading.type.size, '56px');
  assert.equal(r.notFound.parts.action.colors.background, 'rgb(200, 241, 105)');
  assert.ok(r.notFound.parts.art.icons.length >= 1);
  assert.ok(existsSync(join(out, r.notFound.shot)));

  // Validation: messages read, tokens extracted, unsafe forms skipped.
  const byLabel = Object.fromEntries(r.validation.fields.map((f) => [f.label, f]));
  assert.equal(byLabel.Email.message.text, 'This field is required');
  assert.deepEqual(byLabel.Email.messages.map((m) => m.text), ['This field is required', 'Enter a valid email address']);
  assert.equal(byLabel.Email.messages[1].typed, 'not-an-email');
  assert.equal(byLabel.Email.message.tokens.colors.text, 'rgb(217, 45, 74)');
  assert.equal(byLabel.Email.message.tokens.type.weight, '600');
  assert.ok(byLabel.Email.message.tokens.icons.some((i) => i.kind === 'svg'));
  assert.equal(byLabel.Email.states.invalid.colors.border, 'rgb(217, 45, 74)');
  assert.equal(byLabel.Email.states.focus.colors.outline, 'rgb(200, 241, 105)');
  assert.equal(byLabel['Full name'].message.text, 'This field is required');
  assert.equal(byLabel['Full name'].messages[1].text, 'Use at least 3 characters');
  // A page with no custom message still shows what the browser itself would say.
  assert.match(byLabel.Nickname.message.native, /lengthen this text/);
  assert.ok(existsSync(join(out, byLabel.Email.shot)));
  const skipped = r.validation.skipped.map((s) => `${s.label}: ${s.reason}`).join(' | ');
  assert.match(skipped, /Password: (password field|sensitive)/i);
  assert.match(skipped, /Work email: (form has a password|sign-in)/i);

  // Loading, empty, controls, toasts.
  assert.ok(r.loading.groups.some((g) => g.selector === '.skeleton' && g.count === 3), JSON.stringify(r.loading.groups));
  assert.equal(r.loading.groups[0].motion.gradient, true);
  assert.match(r.loading.groups[0].motion.animation, /shimmer/);
  assert.ok(r.empty.some((e) => e.text === 'No projects yet' && e.hasArt && e.cta === 'Create a project'), JSON.stringify(r.empty));
  assert.ok(r.controls.disabled.some((c) => c.label === 'Saved'));
  const saved = r.controls.disabled.find((c) => c.label === 'Saved');
  assert.ok(saved.changes.some((c) => c.path === 'colors.background'), JSON.stringify(saved.changes));
  assert.ok(r.controls.readonly.some((c) => c.type === '' || c.tag === 'input'));
  assert.ok(r.toasts.some((x) => x.kind === 'error' && /Network error/.test(x.text)), JSON.stringify(r.toasts));
  assert.deepEqual(Object.keys(r.counts), ['notFound', 'validation', 'loading', 'empty', 'toasts', 'disabled', 'readonly']);
  assert.ok(r.tokens.colors.some((c) => c.hex === '#d92d4a'));
});

test('a guard that refuses everything stops the capture', { timeout: 60_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const r = await captureEdgeStates(url, { requestGuard: async () => false }).catch((e) => e);
  // Either it throws on load or every part reports an error; nothing is captured.
  if (r instanceof Error) return;
  assert.ok(r.errors.length > 0);
  assert.equal(r.validation.fields.length, 0);
});

// Most real home pages (stripe.com aside) have no form with rules, so the
// capture came back with no validation states at all. It now follows the
// site's own contact link, never a sign-in one, and still never posts.
test('with no form on the page, validation is read on the contact page', { timeout: 120_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const seen = [];
  const home = '<!doctype html><html><head><title>Home</title></head><body><nav><a href="/login">Log in</a> <a href="/signup?contact=1">Contact us to sign up</a></nav><main><h1>Welcome</h1><a href="/company/contact-sales">Contact sales</a></main></body></html>';
  const contact = '<!doctype html><html><head><title>Contact</title><style>input:user-invalid{border:2px solid rgb(200,0,0)}</style></head><body><form action="/company/contact-sales" method="post"><label for="e">Work email *</label><input id="e" name="email" type="email" required><label for="n">Name *</label><input id="n" name="name"><button>Send</button></form></body></html>';
  const srv = http.createServer((req, res) => {
    seen.push(`${req.method} ${req.url}`);
    if (req.method !== 'GET') { res.writeHead(200); res.end('posted'); return; }
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(home); return; }
    if (req.url === '/company/contact-sales') { res.writeHead(200, { 'content-type': 'text/html' }); res.end(contact); return; }
    res.writeHead(404, { 'content-type': 'text/html' }); res.end('<h1>Page not found</h1>');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const r = await captureEdgeStates(`http://127.0.0.1:${srv.address().port}/`, {});
    assert.match(r.validation.page, /\/company\/contact-sales$/);
    const email = r.validation.fields.find((f) => f.type === 'email');
    assert.ok(email && (email.message?.native || email.states?.invalid), JSON.stringify(r.validation));
    assert.ok(r.validation.fields.some((f) => f.label.startsWith('Name')), 'a starred label counts as required');
    assert.ok(seen.every((h) => h.startsWith('GET ')), seen.join(', '));
    assert.ok(!seen.some((h) => /login|signup/.test(h)), seen.join(', '));
  } finally { srv.close(); }
});

// linear.app: an unknown top-level path is taken for a workspace and shows a
// sign-in form; the docs answer a real 404. The second probe used to share a
// context with the first, whose safety net closed it on sight.
test('when the root answers an unknown path with sign-in, a section\'s 404 page is found', { timeout: 120_000 }, async (t) => {
  if (!canRun) return t.skip('no Chromium');
  const srv = http.createServer((req, res) => {
    if (req.url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>Acme</title><h1>Acme</h1>'); return; }
    if (/^\/designlang-404-/.test(req.url)) { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>Acme</title><h1>Log in to Acme</h1><button>Continue with email</button>'); return; }
    // A github.com-style 404: the words are in the title and a picture, and the
    // first heading on the page belongs to the footer.
    if (/^\/docs\//.test(req.url)) { res.writeHead(404, { 'content-type': 'text/html' }); res.end('<!doctype html><meta charset="utf-8"><title>Page not found · Acme</title><main><img alt="404 This is not the page you are looking for" width="400" height="200" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></main><footer><h2>The developer newsletter</h2></footer>'); return; }
    res.writeHead(404, { 'content-type': 'text/html' }); res.end('<!doctype html><title>Docs</title><main><h1>Not found</h1><p>This page does not exist.</p></main>');
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const r = await captureEdgeStates(`http://127.0.0.1:${srv.address().port}/`, { limits: { validationMs: 2000 } });
    assert.ok(!r.errors.some((e) => e.part === 'notFound'), JSON.stringify(r.errors));
    assert.equal(r.notFound.captured, true, JSON.stringify(r.notFound));
    assert.match(r.notFound.url, /\/docs\/designlang-404-/);
    assert.equal(r.notFound.heading, 'Page not found');
    assert.equal(r.notFound.probes.length, 1);
    assert.match(r.notFound.probes[0].reason, /sign-in/);
  } finally { srv.close(); }
});
