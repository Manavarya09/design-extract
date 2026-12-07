// Plain sentences a team can act on, from a robustness result. Pure, shared by
// the CLI and the project page, so both say the same thing:
//
//   "At 320px the page scrolls sideways: header#navbar-main ("Deliver to
//    India") runs 680px past the right edge."
//
// Every sentence names the condition, the element (its text when it has some)
// and the size of the problem.

const PREFIX = {
  baseline: 'On the page as it is',
  rtl: 'Right to left',
  zoom200: 'At 200% text',
  reflow320: 'At 320px',
  forcedColors: 'In forced colours',
  reducedMotion: 'With reduced motion on',
  contrastMore: 'With more contrast',
  dark: 'In dark mode',
  longText: 'With 40% longer text',
};

const quote = (t, n = 40) => {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  return `"${s.length > n ? `${s.slice(0, n - 1)}…` : s}"`;
};

// The last part of a long selector is what a person can find in DevTools.
export function shortSelector(sel, n = 60) {
  const s = String(sel || '');
  if (s.length <= n) return s;
  const parts = s.split(' > ');
  let out = parts.pop();
  while (parts.length && out.length + parts[parts.length - 1].length + 3 <= n) out = `${parts.pop()} > ${out}`;
  return out.length > n ? `…${out.slice(-(n - 1))}` : out;
}

function who(i) {
  const q = quote(i.text);
  return q ? `${q} (${shortSelector(i.selector)})` : shortSelector(i.selector);
}

/** One sentence for one issue under one condition. */
export function issueSentence(i, conditionId = 'baseline') {
  const at = PREFIX[conditionId] || conditionId;
  switch (i.type) {
    case 'overflow-x':
      return /scrolls sideways/.test(i.detail || '')
        ? `${at}, ${i.detail}.`
        : `${at} the page scrolls sideways: ${who(i)} ${i.detail}.`;
    case 'offscreen-start':
      return `${at}, ${who(i)} ${i.detail}.`;
    case 'clipped':
      return `${at}, text is cut off in ${shortSelector(i.selector)}: ${quote(i.text) || 'its text'}${i.amount ? ` loses ${i.amount}px` : ' is clipped'}.`;
    case 'truncated':
      return `${at}, ${quote(i.text) || 'text'} is cut short with an ellipsis in ${shortSelector(i.selector)}.`;
    case 'overlap': {
      const [a, b] = String(i.text || '').split(' / ');
      return `${at}, ${quote(a, 30) || 'one line'} and ${quote(b, 30) || 'another'} are drawn on top of each other (${shortSelector(i.selector, 40)}).`;
    }
    case 'contrast':
      return `${at}, ${quote(i.text) || shortSelector(i.selector)} is ${i.foreground} on ${i.background} at ${i.ratio}:1; it needs ${i.needed}:1${i.count > 1 ? ` (${i.count} elements)` : ''}.`;
    case 'boundary-lost':
      return `${at}, the ${quote(i.text) || 'control'} button loses its edge: ${i.detail.replace(/^its edge is/, 'it is')}.`;
    case 'icon-hidden':
      return `${at}, the icon-only control ${quote(i.text) || shortSelector(i.selector)} may disappear.`;
    case 'motion-running':
    case 'pulse-running':
      return `${at}, ${shortSelector(i.selector)}: ${i.detail}.`;
    case 'media-autoplay':
      return `${at}, a video (${shortSelector(i.selector)}) keeps playing.`;
    case 'smooth-scroll':
      return `${at}, smooth scrolling stays on.`;
    case 'pixels-changing':
      return `${at}, ${i.detail}.`;
    default:
      return `${at}, ${who(i)}: ${i.detail}.`;
  }
}

const RANK = { error: 0, warn: 1 };

/**
 * The headline for one condition: its worst issue as a sentence, or what it
 * found when nothing failed (including that the site does not respond to a
 * preference at all).
 */
export function conditionHeadline(c) {
  if (!c) return '';
  if (c.status === 'skipped') return `${PREFIX[c.id] || c.id}: not measured, ${c.note || 'skipped'}.`;
  if (c.status === 'error') return `${PREFIX[c.id] || c.id}: not measured, ${c.note || 'it could not be loaded'}.`;
  const issues = [...(c.issues || [])].sort((a, b) => (RANK[a.severity] ?? 2) - (RANK[b.severity] ?? 2) || (b.amount || 0) - (a.amount || 0));
  if (issues.length) {
    const more = issues.length - 1;
    return `${issueSentence(issues[0], c.id)}${more ? ` And ${more} more ${more === 1 ? 'problem' : 'problems'}.` : ''}`;
  }
  if (c.info && c.info.responded === false) return `${PREFIX[c.id]}, the page looks the same: it does not respond to this preference, and nothing became unreadable.`;
  if (c.id === 'reflow320') return 'At 320px nothing scrolls sideways and no text is cut off.';
  if (c.id === 'reducedMotion') return c.info && c.info.animations ? `With reduced motion on, all ${c.info.animations} animations stop or only fade.` : 'With reduced motion on, nothing keeps moving.';
  return `${PREFIX[c.id] || c.id}, nothing broke.`;
}

/** Up to `n` sentences for the WCAG 2.2 checks, worst first. */
export function wcagSentences(w, n = 6) {
  if (!w) return [];
  const out = [];
  for (const f of w.focus?.issues || []) {
    if (f.type === 'focus-none') out.push(`${quote(f.text) || f.selector} shows no change when it takes keyboard focus (2.4.7).`);
    else if (f.type === 'focus-obscured') out.push(`${quote(f.text) || f.selector} is hidden while focused: ${f.detail} (2.4.11).`);
  }
  for (const f of w.targetSize?.failures || []) out.push(`${quote(f.text) || shortSelector(f.selector)} is ${f.width}x${f.height}px with another target within 24px (2.5.8).`);
  for (const f of (w.contrast?.failures || []).filter((x) => x.severity === 'error')) out.push(issueSentence(f, 'baseline').replace(/^On the page as it is, /, '').replace(/^./, (m) => m.toUpperCase()));
  return out.slice(0, n);
}
