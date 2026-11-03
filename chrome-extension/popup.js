// The toolbar popup. Opens, reads the active tab with the content script, shows
// a local preview, and can send the URL to designlang to be saved for real.
//
//   preview  collectPage() runs in the tab -> lib/analyze.js -> the cards
//   sign in  a dlx_ key pasted once, kept in chrome.storage.local
//   save     POST /api/extension/save, which reads the page on the server,
//            spends a credit and creates the Vault project

import { collectPage } from './content/collect.js';
import { buildPreview, displayFont, isUsable } from './lib/analyze.js';
import { checkKey, clearKey, loadKey, saveKey, saveToProjects } from './lib/api.js';
import { KEY_PAGE, SITE_BASE } from './lib/config.js';
import { hostOf, isPreviewableUrl, isSavableUrl, percent, projectLink, toCssVariables, tokenChips } from './lib/format.js';
import { inkOn } from './lib/color.js';

const $ = (id) => document.getElementById(id);
const storage = chrome.storage.local;

const state = { tab: null, preview: null, key: null, plan: null };

const open = (url) => { chrome.tabs.create({ url }); window.close(); };
const announce = (text) => { $('live').textContent = ''; setTimeout(() => { $('live').textContent = text; }, 30); };

function show(view) {
  for (const id of ['view-loading', 'view-blocked', 'view-main', 'view-key']) $(id).hidden = id !== `view-${view}`;
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') Object.assign(node.style, v);
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

// ---- header -------------------------------------------------------------

function renderAccount() {
  const btn = $('acct-btn');
  btn.classList.toggle('is-on', !!state.key);
  $('acct-label').textContent = state.key ? (state.plan === 'pro' ? 'Pro' : state.plan ? 'Connected' : 'Connected') : 'Add key';
  btn.setAttribute('aria-label', state.key ? 'Account key, connected' : 'Account key, not connected');
}

// ---- the preview --------------------------------------------------------

function renderPreview() {
  const p = state.preview;
  const host = hostOf(state.tab.url) || new URL(state.tab.url).host;
  $('hero-host').textContent = host;
  $('hero-title').textContent = p.title || state.tab.url;
  $('hero-meta').textContent = `${p.sampled} elements read`;

  const strip = $('strip');
  strip.replaceChildren(...p.palette.slice(0, 8).map((c) => el('i', { style: { background: c.hex, flexGrow: String(Math.max(c.share, 0.04)) } })));

  const roleOf = new Map();
  for (const [role, hex] of Object.entries(p.roles)) if (hex && !roleOf.has(hex)) roleOf.set(hex, role === 'background' ? 'bg' : role);
  const list = $('swatches');
  list.replaceChildren(...p.palette.slice(0, 12).map((c) => {
    const ink = inkOn(c.hex);
    const btn = el('button', {
      type: 'button',
      class: 'sw',
      'aria-label': `Copy ${c.hex}${roleOf.has(c.hex) ? `, ${roleOf.get(c.hex)}` : ''}`,
      style: { background: c.hex, color: ink },
    });
    if (roleOf.has(c.hex)) btn.append(el('span', { class: 'role', text: roleOf.get(c.hex) }));
    btn.append(el('b', { text: c.hex }));
    const pct = percent(c.share);
    if (pct) btn.append(el('span', { text: pct }));
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(c.hex);
        btn.classList.add('copied');
        announce(`Copied ${c.hex}`);
        setTimeout(() => btn.classList.remove('copied'), 1100);
      } catch {
        announce('Could not copy. The browser blocked the clipboard.');
      }
    });
    return el('li', {}, btn);
  }));

  const fonts = $('fonts');
  const rows = [];
  const { heading, body, families } = p.fonts;
  if (heading) rows.push({ name: heading, use: heading === body ? 'Headings and body' : 'Headings' });
  if (body && body !== heading) rows.push({ name: body, use: 'Body' });
  for (const f of families) {
    if (rows.length >= 3) break;
    if (!rows.some((r) => r.name === f.family)) rows.push({ name: f.family, use: percent(f.share) ? `${percent(f.share)} of text` : 'Also used' });
  }
  if (!rows.length) {
    fonts.replaceChildren(el('li', {}, el('span', { class: 'us', text: 'Only system fonts found.' })));
  } else {
    fonts.replaceChildren(...rows.map((r) => {
      const family = r.name.replace(/["\\;{}]/g, '');
      return el('li', {},
        el('span', { class: 'aa', 'aria-hidden': 'true', text: 'Aa', style: { fontFamily: `"${family}", system-ui, sans-serif` } }),
        el('span', { class: 'nm', text: displayFont(r.name), title: displayFont(r.name) }),
        el('span', { class: 'us', text: r.use }));
    }));
  }

  const chips = tokenChips(p);
  $('tokens').replaceChildren(...(chips.length
    ? chips.slice(0, 4).map((c) => el('div', {}, el('dt', { text: c.label }), el('dd', { text: c.value })))
    : [el('div', {}, el('dt', { text: 'Tokens' }), el('dd', { text: 'None found' }))]));

  const canSave = isSavableUrl(state.tab.url);
  $('save-btn').disabled = !canSave;
  $('cost').textContent = canSave
    ? 'Reads the page on our servers and uses 1 credit.'
    : 'Only public websites can be saved. This preview is local.';
}

function setResult(kind, title, text, action) {
  const box = $('result');
  box.className = `result${kind === 'error' ? ' is-error' : kind === 'note' ? ' is-note' : ''}`;
  const parts = [el('h2', { text: title })];
  if (text) parts.push(el('p', { text }));
  if (action) {
    const btn = el('button', { type: 'button', class: 'btn', text: action.label });
    btn.addEventListener('click', action.run);
    parts.push(btn);
  }
  box.replaceChildren(...parts);
  box.hidden = false;
  announce(text ? `${title}. ${text}` : title);
}

// ---- save ---------------------------------------------------------------

function setSaving(on) {
  const btn = $('save-btn');
  btn.disabled = on || !isSavableUrl(state.tab.url);
  btn.setAttribute('aria-busy', on ? 'true' : 'false');
  $('save-label').textContent = on ? 'Reading the page…' : 'Save to my projects';
}

function creditLine(res) {
  if (res.used == null || res.limit == null) return '';
  return state.plan === 'pro' || res.limit > 3
    ? `${res.used} of ${res.limit} credits used this month.`
    : `${res.used} of ${res.limit} free runs used.`;
}

async function onSave() {
  if (!state.key) { showKey({ fromSave: true }); return; }
  $('result').hidden = true;
  setSaving(true);
  const res = await saveToProjects(state.key, state.tab.url);
  setSaving(false);
  if (!res.ok) {
    const badKey = res.status === 401;
    setResult('error', badKey ? 'Key not accepted' : 'Could not save', res.error, badKey ? { label: 'Update key', run: () => showKey({}) } : null);
    return;
  }
  const link = projectLink(SITE_BASE, res.projectId);
  if (res.duplicate) {
    setResult('note', 'Already up to date', `${res.projectName} has no new changes since the last save.`, { label: 'Open project', run: () => open(link) });
    return;
  }
  setResult('ok', res.created ? `Saved to a new project` : `Saved to ${res.projectName}`,
    `${res.created ? `${res.projectName} is ready. ` : ''}${creditLine(res)}`.trim(),
    { label: 'Open project', run: () => open(link) });
}

// ---- key ----------------------------------------------------------------

function keyError(message) {
  const box = $('key-error');
  box.textContent = message || '';
  box.hidden = !message;
}

function showKey({ fromSave = false } = {}) {
  const connected = !!state.key;
  $('key-title').textContent = connected ? 'Connected' : 'Connect your account';
  $('key-intro').textContent = connected
    ? 'This browser can save sites to your designlang projects.'
    : fromSave
      ? 'Add a key to save this site. It reads the page on designlang.app and keeps it in your projects.'
      : 'Saving runs a real read on designlang.app and keeps it in your projects. Paste a key to connect.';
  $('key-form').hidden = connected;
  $('key-connected').hidden = !connected;
  $('key-plan').textContent = state.plan ? `Plan: ${state.plan === 'pro' ? 'Pro' : 'Free'}.` : 'Your key is saved in this browser.';
  keyError('');
  show('key');
  (connected ? $('key-remove') : $('key-input')).focus();
}

async function onKeySubmit(e) {
  e.preventDefault();
  const value = $('key-input').value.trim();
  const btn = $('key-save');
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  $('key-save-label').textContent = 'Checking…';
  keyError('');
  const checked = await checkKey(value);
  btn.disabled = false;
  btn.setAttribute('aria-busy', 'false');
  $('key-save-label').textContent = 'Connect';
  if (!checked.ok) { keyError(checked.error); $('key-input').focus(); return; }
  await saveKey(storage, value);
  state.key = value;
  state.plan = checked.plan;
  $('key-input').value = '';
  renderAccount();
  backToMain();
  setResult('note', 'Connected', `You are on the ${checked.plan === 'pro' ? 'Pro' : 'Free'} plan. Save this site whenever you like.`);
}

async function onKeyRemove() {
  await clearKey(storage);
  state.key = null;
  state.plan = null;
  renderAccount();
  backToMain();
  announce('Key removed from this browser');
}

function backToMain() {
  if (state.preview) show('main');
  else show('blocked');
}

// ---- start --------------------------------------------------------------

function blocked(message) {
  $('blocked-why').textContent = message;
  show('blocked');
}

async function init() {
  $('acct-btn').addEventListener('click', () => showKey({}));
  $('key-form').addEventListener('submit', onKeySubmit);
  $('key-cancel').addEventListener('click', backToMain);
  $('key-remove').addEventListener('click', onKeyRemove);
  $('save-btn').addEventListener('click', onSave);
  $('copy-btn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(toCssVariables(state.preview));
      $('copy-btn').textContent = 'Copied';
      announce('CSS variables copied');
      setTimeout(() => { $('copy-btn').textContent = 'Copy CSS'; }, 1200);
    } catch {
      announce('Could not copy. The browser blocked the clipboard.');
    }
  });
  for (const [id, url] of [['key-link', KEY_PAGE], ['foot-site', SITE_BASE], ['foot-projects', `${SITE_BASE}/projects`]]) {
    $(id).addEventListener('click', (e) => { e.preventDefault(); open(url); });
  }

  state.key = await loadKey(storage);
  renderAccount();
  if (state.key) {
    checkKey(state.key).then((r) => {
      if (r.ok) { state.plan = r.plan; renderAccount(); }
    });
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  state.tab = tab;
  if (!tab?.url || !isPreviewableUrl(tab.url)) {
    blocked('Browser pages, new tabs and local files cannot be read by extensions. Open a website and try again.');
    return;
  }

  try {
    const [injected] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: collectPage });
    const page = injected?.result;
    if (!page) throw new Error('empty');
    const preview = buildPreview(page, page.samples);
    if (!isUsable(preview)) {
      blocked('This page has too little on it to read yet. Let it finish loading, then open designlang again.');
      return;
    }
    state.preview = preview;
    renderPreview();
    show('main');
  } catch {
    blocked('The browser does not let extensions read this page (the Chrome Web Store and a few others are protected). Try another site.');
  }
}

init();
