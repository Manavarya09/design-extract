// Chapter assembly: turn validated model output and the ledger into the
// document, add the deterministic do/don't chapter, and handle edits.
// Pure: no network, no clock except what the caller passes in.

import { CHAPTERS, CHAPTER_TITLES } from './config.js';
import { buildAllowed, flagText, validateChapter } from './validate.js';

export const DOC_VERSION = 1;
const NOT_CAPTURED = {
  logo: 'No logo or brand asset measurements were captured in this snapshot. Read the site again to include them.',
  voice: 'No copy was measured in this snapshot. Read the site again to include the voice and tone.',
  motion: 'No motion was measured in this snapshot.',
  components: 'No components were counted in this snapshot.',
  space: 'No spacing or layout was measured in this snapshot.',
  type: 'No typography was measured in this snapshot.',
  color: 'No colours were measured in this snapshot.',
  a11y: 'There were no colour pairs to check in this snapshot.',
  overview: 'This snapshot has too little measured data to summarise.',
};

// Facts that count towards whether a chapter has anything to say (the WCAG
// thresholds are constants, not measurements).
export function measuredIds(ledger, chapter) {
  return (ledger.byChapter[chapter] || []).filter((id) => !id.startsWith('wcag.'));
}

export function chapterEligible(ledger, chapter) {
  return measuredIds(ledger, chapter).length >= 2;
}

// The do and don't pairs, written in code from real tokens. Every value is a
// marker, so these pass the same validation as written text.
export function buildDos(ledger) {
  const has = (id) => Object.hasOwn(ledger.facts, id);
  const first = (prefix) => ledger.order.find((id) => id.startsWith(prefix));
  const items = [];

  if (has('contrast.text-bg')) {
    const f = ledger.facts['contrast.text-bg'];
    items.push({
      id: 'text',
      doText: 'Set body text in {{color.text}} on {{color.background}}, which measures {{contrast.text-bg}}.',
      dontText: has('contrast.worst') ? 'Avoid the role pair that measures only {{contrast.worst}}; the AA minimum is {{wcag.aa}}.' : null,
      doExample: { type: 'contrast', fg: f.meta.fg, bg: f.meta.bg, ratio: f.text },
      dontExample: has('contrast.worst') ? { type: 'contrast', fg: ledger.facts['contrast.worst'].meta.fg, bg: ledger.facts['contrast.worst'].meta.bg, ratio: ledger.facts['contrast.worst'].text } : null,
      cites: ['color.text', 'color.background', 'contrast.text-bg', ...(has('contrast.worst') ? ['contrast.worst', 'wcag.aa'] : [])].filter(has),
    });
  }
  if (has('font.heading') && has('font.body')) {
    items.push({
      id: 'type',
      doText: 'Set headings in {{font.heading}} and body copy in {{font.body}}.',
      dontText: has('count.fonts') ? 'Do not add a family beyond the {{count.fonts}} measured on the site.' : null,
      doExample: { type: 'font', heading: ledger.facts['font.heading'].text, body: ledger.facts['font.body'].text },
      dontExample: null,
      cites: ['font.heading', 'font.body', ...(has('count.fonts') ? ['count.fonts'] : [])],
    });
  }
  const steps = ledger.order.filter((id) => id.startsWith('space.') && id !== 'space.base');
  if (steps.length >= 2) {
    const pick = [steps[0], steps[Math.floor(steps.length / 2)], steps[steps.length - 1]];
    items.push({
      id: 'space',
      doText: `Space elements from the measured scale: ${pick.map((id) => `{{${id}}}`).join(', ')}.`,
      dontText: `Do not introduce spacing values off the measured scale, which starts at {{${has('space.base') ? 'space.base' : pick[0]}}}.`,
      doExample: { type: 'space', px: pick.map((id) => ledger.facts[id].meta.px) },
      dontExample: null,
      cites: [...pick, ...(has('space.base') ? ['space.base'] : [])],
    });
  }
  const radiusId = first('comp.buttons.radius') || first('radius.');
  if (radiusId) {
    const px = ledger.facts[radiusId].meta.px;
    items.push({
      id: 'radius',
      doText: radiusId.startsWith('comp.') ? 'Round buttons to {{comp.buttons.radius}}, as measured.' : `Use the measured corner radius {{${radiusId}}}.`,
      dontText: `Do not use corner radii other than the measured ones, such as {{${radiusId}}}.`,
      doExample: { type: 'radius', px },
      dontExample: null,
      cites: [radiusId],
    });
  }
  const durs = ledger.order.filter((id) => id.startsWith('motion.dur.'));
  if (durs.length) {
    const longest = durs.reduce((a, b) => (ledger.facts[b].meta.ms > ledger.facts[a].meta.ms ? b : a));
    items.push({
      id: 'motion',
      doText: `Keep transitions to the measured durations, up to {{${longest}}}.`,
      dontText: `Do not animate for longer than {{${longest}}}.`,
      doExample: { type: 'motion', ms: ledger.facts[longest].meta.ms },
      dontExample: null,
      cites: [longest],
    });
  }
  return items;
}

function dosBlocks(items) {
  const blocks = [];
  for (const it of items) {
    blocks.push({ kind: 'do', text: it.doText, cites: it.cites, example: it.doExample });
    if (it.dontText) blocks.push({ kind: 'dont', text: it.dontText, cites: it.cites, example: it.dontExample });
  }
  return blocks;
}

// written: { chapterId: [validated blocks] }. Chapters that could not be
// written for lack of facts come out as status 'empty' with an honest note.
export function assembleDocument({ ledger, written, meta }) {
  const chapters = [];
  for (const c of CHAPTERS) {
    const blocks = written[c.id];
    if (blocks?.length) {
      chapters.push({ id: c.id, title: c.title, status: 'ai', blocks: blocks.map((b, i) => ({ id: `${c.id}-${i + 1}`, kind: b.kind, text: b.text, cites: b.cites })) });
    } else {
      chapters.push({ id: c.id, title: c.title, status: 'empty', note: NOT_CAPTURED[c.id], blocks: [] });
    }
  }
  const dos = buildDos(ledger);
  chapters.push(dos.length
    ? { id: 'dos', title: 'Do and don’t', status: 'rules', blocks: dosBlocks(dos).map((b, i) => ({ id: `dos-${i + 1}`, ...b })) }
    : { id: 'dos', title: 'Do and don’t', status: 'empty', note: 'Too little was measured to draw examples from.', blocks: [] });
  const keep = { facts: ledger.facts, order: ledger.order, byChapter: ledger.byChapter };
  return { v: DOC_VERSION, ...meta, chapters, ledger: keep };
}

export function chapterNumber(doc, id) {
  const shown = doc.chapters.filter((c) => c.status !== 'empty' || c.note);
  return String(shown.findIndex((c) => c.id === id) + 1).padStart(2, '0');
}

// Replace one chapter's written blocks (a regeneration). Edited blocks in it are lost.
export function replaceChapter(doc, chapterId, blocks) {
  const chapters = doc.chapters.map((c) => (c.id !== chapterId ? c : {
    id: c.id, title: c.title, status: 'ai',
    blocks: blocks.map((b, i) => ({ id: `${c.id}-${i + 1}`, kind: b.kind, text: b.text, cites: b.cites })),
  }));
  return { ...doc, chapters };
}

// An edit made by a person. Their words stay; problems are listed so the
// page can show them. Returns { doc } or { error }.
export function applyEdit(doc, chapterId, blockId, text, maxChars) {
  const clean = String(text ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim();
  if (!clean) return { error: 'The text cannot be empty. Remove the block instead.' };
  if (clean.length > maxChars) return { error: `Keep each block under ${maxChars} characters.` };
  const chapter = doc.chapters.find((c) => c.id === chapterId);
  const block = chapter?.blocks.find((b) => b.id === blockId);
  if (!block || chapter.status === 'rules') return { error: 'That block cannot be edited.' };
  const flags = flagText(clean, doc.ledger);
  const cites = [...new Set([...clean.matchAll(/\{\{\s*([a-z0-9._-]{1,48})\s*\}\}/gi)].map((m) => m[1].toLowerCase()).filter((id) => Object.hasOwn(doc.ledger.facts, id)))];
  const next = {
    ...doc,
    chapters: doc.chapters.map((c) => (c.id !== chapterId ? c : {
      ...c,
      blocks: c.blocks.map((b) => (b.id !== blockId ? b : { ...b, text: clean, cites, edited: true, flags })),
    })),
  };
  return { doc: next, flags };
}

export function removeBlock(doc, chapterId, blockId) {
  const chapter = doc.chapters.find((c) => c.id === chapterId);
  if (!chapter || chapter.status === 'rules' || !chapter.blocks.some((b) => b.id === blockId)) return null;
  return { ...doc, chapters: doc.chapters.map((c) => (c.id !== chapterId ? c : { ...c, blocks: c.blocks.filter((b) => b.id !== blockId) })) };
}

export function titleOf(id) {
  return CHAPTER_TITLES[id] || (id === 'dos' ? 'Do and don’t' : id);
}

// Re-run validation over a stored document (used by tests and as a guard
// before a public page is served). Returns the problems found.
export function auditDocument(doc) {
  const allow = buildAllowed(doc.ledger);
  const problems = [];
  for (const c of doc.chapters) {
    if (c.status !== 'ai') continue;
    for (const b of c.blocks) {
      if (b.edited) continue;
      const r = validateChapter([b], doc.ledger, { chapter: c.id, allow });
      if (!r.blocks.length || r.dropped.length) problems.push({ chapter: c.id, block: b.id, dropped: r.dropped });
    }
  }
  return problems;
}
