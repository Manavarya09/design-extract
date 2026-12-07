'use client';

// "Build my library": five questions about what someone is making, then a
// list of library items that fit, which they can trim, download as a zip of
// briefs or copy as one prompt for a coding agent. StarterButton loads this
// file when it is needed: on a first visit, or when its button is pressed.
// The picking is in lib/library/starter.js; the answers and the list are kept
// in the browser, so the library is still there on the next visit.

import { useEffect, useMemo, useRef, useState } from 'react';
import { buildIndex } from '../../lib/library/search.js';
import { QUESTIONS, pickLibrary, projectBrief, libraryName } from '../../lib/library/starter.js';
import useAccount from '../components/account/useAccount';
import { openPaywall } from '../../lib/api.js';

const KEY = 'dl-library-starter';
const KIND = { ui: 'Components', fx: 'Effects', motion: 'Motion', app: 'Mobile screens' };
const EMPTY = { building: '', field: '', feel: '', needs: [], words: '' };

async function briefs(items) {
  return Promise.all(items.map(async (s) => {
    const res = await fetch(`/library-prompt/${s.slug}.md`);
    if (!res.ok) throw new Error(`No brief for ${s.name}`);
    return res.text();
  }));
}

const combined = (answers, items, texts) => `${projectBrief(answers, items)}\n${items.map((s, i) => `---\n\n# ${i + 1}. ${s.name}\n\n${texts[i].trim()}\n`).join('\n')}`;

export default function Starter({ items, start = false, handle, onCount }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const bySlug = useMemo(() => new Map(items.map((s) => [s.slug, s])), [items]);
  const index = useMemo(() => buildIndex(items), [items]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(EMPTY);
  const [picks, setPicks] = useState(null);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  // Taking the briefs away needs an account wherever the site can sign people in.
  const account = useAccount();
  const locked = account.enabled && !account.user;
  const gate = () => { if (!locked) return false; dialog.current?.close(); openPaywall('prompt'); return true; };
  const last = QUESTIONS.length; // the free-text step; the result comes after it

  const save = (a, p) => { try { window.localStorage.setItem(KEY, JSON.stringify({ answers: a, picks: p })); } catch { /* private window */ } };
  const open = () => { if (!dialog.current?.open) dialog.current?.showModal(); };
  const close = () => dialog.current?.close();
  // However it is closed (the button, the backdrop, Escape), it is not
  // offered again unasked.
  const closed = () => { try { if (!window.localStorage.getItem(KEY)) window.localStorage.setItem(KEY, JSON.stringify({ skipped: true })); } catch { /* private window */ } };
  useEffect(() => { if (handle) handle.current = open; });
  useEffect(() => { onCount?.(picks?.length || 0); }, [picks, onCount]);

  // A saved library comes back; a first visit is asked the questions.
  useEffect(() => {
    let kept = null;
    try { kept = JSON.parse(window.localStorage.getItem(KEY) || 'null'); } catch { /* unreadable: ask again */ }
    if (kept?.picks?.length) {
      setAnswers({ ...EMPTY, ...kept.answers });
      setPicks(kept.picks.filter((p) => bySlug.has(p.slug)));
      if (start) open();
    } else if (!kept || start) open();
  }, [bySlug, start]);

  // Each step starts at its heading, for the keyboard and for screen readers.
  useEffect(() => { if (dialog.current?.open) heading.current?.focus(); }, [step, picks === null]);

  const q = QUESTIONS[step];
  const chosen = q ? (q.many ? answers[q.key].length > 0 : Boolean(answers[q.key])) : true;
  const choose = (key) => {
    if (q.many) setAnswers((a) => ({ ...a, [q.key]: a[q.key].includes(key) ? a[q.key].filter((k) => k !== key) : [...a[q.key], key] }));
    else { setAnswers((a) => ({ ...a, [q.key]: key })); setStep((n) => n + 1); }
  };
  const finish = () => { const p = pickLibrary(answers, index); setPicks(p); save(answers, p); setNote(''); };
  const restart = () => { setPicks(null); setAnswers(EMPTY); setStep(0); setNote(''); };
  const remove = (slug) => setPicks((p) => { const next = p.filter((x) => x.slug !== slug); save(answers, next); return next; });

  const list = (picks || []).map((p) => ({ ...bySlug.get(p.slug), why: p.why })).filter((s) => s.slug);
  const name = libraryName(answers);

  const copy = async () => {
    if (gate()) return;
    setBusy('copy'); setNote('');
    try {
      const text = combined(answers, list, await briefs(list));
      await navigator.clipboard.writeText(text);
      setNote(`Copied: one prompt, ${list.length} briefs, about ${Math.round(text.split(/\s+/).length / 100) * 100} words. Paste it into your coding agent.`);
    } catch { setNote('Could not copy. Download the zip instead: PROMPT.md inside it is the same text.'); }
    setBusy('');
  };
  const download = async () => {
    if (gate()) return;
    setBusy('zip'); setNote('');
    try {
      const texts = await briefs(list);
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const folder = zip.folder('my-library');
      folder.file('PROMPT.md', combined(answers, list, texts));
      folder.file('README.md', `# ${name}\n\n${list.length} pieces from the designlang component library, picked for this project.\n\n- \`PROMPT.md\`: everything as one prompt. Give it to a coding agent to build the whole set.\n- \`briefs/\`: one brief per piece, in build order, to build them one at a time.\n- \`library.json\`: the list and your answers.\n\n## The pieces\n\n${list.map((s, i) => `${i + 1}. **${s.name}** (${s.why}). ${s.summary} ${window.location.origin}/library/${s.slug}`).join('\n')}\n`);
      list.forEach((s, i) => folder.file(`briefs/${String(i + 1).padStart(2, '0')}-${s.slug}.md`, texts[i]));
      folder.file('library.json', JSON.stringify({ name, answers, pieces: list.map((s) => ({ slug: s.slug, name: s.name, kind: s.kind, why: s.why })) }, null, 2));
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }));
      const a = document.createElement('a');
      a.href = url; a.download = 'my-library.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      setNote(`Downloaded my-library.zip: ${list.length} briefs, the combined prompt and the list.`);
    } catch { setNote('Could not make the zip. Try again, or use Copy prompt.'); }
    setBusy('');
  };

  return (
    <>
      <dialog ref={dialog} className="st" aria-labelledby="st-h" onClose={closed} onClick={(e) => { if (e.target === dialog.current) close(); }}>
        <div className="st-box">
          <button type="button" className="st-x" onClick={close} aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" fill="none" /></svg>
          </button>

          {picks === null ? (
            <>
              <p className="st-step">{step + 1} of {last + 1}</p>
              <div className="st-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(step + 1) / (last + 1)})` }} /></div>
              {q ? (
                <>
                  <h2 id="st-h" ref={heading} tabIndex={-1}>{q.ask}</h2>
                  {q.many ? <p className="st-sub">Choose as many as you like.</p> : null}
                  <ul className={`st-opts${q.options.length > 6 ? ' st-two' : ''}`}>
                    {q.options.map((o) => {
                      const on = q.many ? answers[q.key].includes(o.key) : answers[q.key] === o.key;
                      return <li key={o.key}><button type="button" aria-pressed={on} onClick={() => choose(o.key)}><b>{o.label}</b>{o.hint ? <span>{o.hint}</span> : null}</button></li>;
                    })}
                  </ul>
                </>
              ) : (
                <>
                  <h2 id="st-h" ref={heading} tabIndex={-1}>Anything particular in mind?</h2>
                  <p className="st-sub">Describe it however you like. “A thing that slides up from the bottom”, “numbers that count up”. Or leave it empty.</p>
                  <textarea className="st-words" rows={3} maxLength={300} value={answers.words} onChange={(e) => setAnswers((a) => ({ ...a, words: e.target.value }))} aria-label="Describe anything particular you want" placeholder="In your own words" />
                </>
              )}
              <div className="st-nav">
                {step > 0 ? <button type="button" className="st-link" onClick={() => setStep((n) => n - 1)}>Back</button> : <button type="button" className="st-link" onClick={close}>Skip, just browse</button>}
                {step === last ? <button type="button" className="st-btn" onClick={finish}>Build my library</button> : q.many || chosen ? <button type="button" className="st-btn" onClick={() => setStep((n) => n + 1)}>{q.many && !chosen ? 'Skip' : 'Next'}</button> : null}
              </div>
            </>
          ) : (
            <>
              <p className="st-step">Your library</p>
              <h2 id="st-h" ref={heading} tabIndex={-1}>{name}</h2>
              <p className="st-sub">{list.length} pieces, in the order to build them. Remove what you do not need.</p>
              <div className="st-acts">
                <button type="button" className="st-btn" onClick={download} disabled={!list.length || Boolean(busy)}>{busy === 'zip' ? 'Packing…' : 'Download zip'}</button>
                <button type="button" className="st-btn st-ghost" onClick={copy} disabled={!list.length || Boolean(busy)}>{busy === 'copy' ? 'Copying…' : 'Copy prompt'}</button>
                <button type="button" className="st-link" onClick={restart}>Start again</button>
              </div>
              <p className="st-note" role="status">{note || (locked ? 'Sign in to download or copy. It is free, and your list is kept.' : '')}</p>
              <ol className="st-list">
                {list.map((s, i) => (
                  <li key={s.slug}>
                    <span className="st-n">{String(i + 1).padStart(2, '0')}</span>
                    <a className={s.kind === 'app' ? 'st-pic st-pic-app' : 'st-pic'} href={`/library/${s.slug}`} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true">
                      {s.poster ? <img src={`/library-poster/${s.slug}.webp?v=${s.poster.v}`} width={s.poster.w} height={s.poster.h} alt="" loading="lazy" decoding="async" /> : null}
                    </a>
                    <div>
                      <a href={`/library/${s.slug}`} target="_blank" rel="noreferrer">{s.name}</a>
                      <p>{KIND[s.kind] || s.kind} · {s.why}</p>
                    </div>
                    <button type="button" className="st-rm" onClick={() => remove(s.slug)} aria-label={`Remove ${s.name}`}>Remove</button>
                  </li>
                ))}
              </ol>
              <p className="st-fine">The zip holds a brief for each piece and one combined prompt. The briefs describe each piece exactly; they are not the source files.</p>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
