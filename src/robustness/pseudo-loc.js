// Pseudo-localisation for the long-text stress test: every letter becomes an
// accented lookalike (so the text stays readable and non-ASCII glyphs get
// tested) and the string grows by 40% by lengthening its words, the way German
// or Finnish copy lengthens English. Placeholders such as {name}, {{count}},
// %s and %1$d are left alone.
//
// pseudoLocalize is deliberately self-contained (no outside references), so
// PSEUDO_SOURCE can be sent into the browser and run on the live DOM with the
// exact algorithm the tests cover.

export const EXPANSION = 0.4;

export function pseudoLocalize(text, opts) {
  const expansion = opts && typeof opts.expansion === 'number' ? opts.expansion : 0.4;
  const markers = !!(opts && opts.markers);
  const MAP = {
    a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ĺ', m: 'ɱ',
    n: 'ñ', o: 'ó', p: 'þ', q: 'ǫ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', v: 'ṽ', w: 'ŵ', x: 'ẋ', y: 'ý', z: 'ž',
    A: 'Å', B: 'Ɓ', C: 'Ç', D: 'Ð', E: 'É', F: 'Ƒ', G: 'Ĝ', H: 'Ĥ', I: 'Í', J: 'Ĵ', K: 'Ķ', L: 'Ĺ', M: 'Ṁ',
    N: 'Ñ', O: 'Ó', P: 'Þ', Q: 'Ǫ', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Ú', V: 'Ṽ', W: 'Ŵ', X: 'Ẋ', Y: 'Ý', Z: 'Ž',
  };
  const src = String(text == null ? '' : text);
  if (!/\p{L}/u.test(src)) return src;
  const accent = (s) => { let o = ''; for (const ch of s) o += MAP[ch] || ch; return o; };
  // Grow a word by `extra` characters by repeating its vowels (else its last letter).
  const lengthen = (word, extra) => {
    if (extra <= 0) return word;
    const chars = [...word];
    const at = [];
    chars.forEach((c, i) => { if (/[aeiouy]/i.test(c)) at.push(i); });
    if (!at.length) at.push(chars.length - 1);
    for (let k = 0; k < extra; k++) {
      const slot = k % at.length;
      chars.splice(at[slot], 0, chars[at[slot]]);
      for (let j = slot; j < at.length; j++) at[j] += 1;
    }
    return chars.join('');
  };
  const pieces = src.split(/(\{\{[^}]*\}\}|\{[^}]*\}|%\d*\$?[sdif@]|%[sdif@])/g);
  const parts = pieces.map((p, i) => (i % 2 === 1 ? { keep: p } : { words: p.split(/(\s+)/) }));
  const slots = [];
  for (const part of parts) {
    if (!part.words) continue;
    part.words.forEach((w, wi) => { if (/\p{L}/u.test(w)) slots.push({ part, wi, len: [...w].length }); });
  }
  const want = Math.ceil([...src].length * (1 + expansion));
  const extra = Math.max(0, want - [...src].length - (markers ? 2 : 0));
  const total = slots.reduce((n, s) => n + s.len, 0) || 1;
  let given = 0;
  slots.forEach((s, i) => {
    s.add = i === slots.length - 1 ? extra - given : Math.floor((extra * s.len) / total);
    given += s.add;
  });
  let out = '';
  for (const part of parts) {
    if (part.keep != null) { out += part.keep; continue; }
    part.words.forEach((w, wi) => {
      const slot = slots.find((s) => s.part === part && s.wi === wi);
      out += slot ? accent(lengthen(w, slot.add)) : w;
    });
  }
  return markers ? `[${out}]` : out;
}

/** Source text of pseudoLocalize, for evaluating inside a page. */
export const PSEUDO_SOURCE = pseudoLocalize.toString();
