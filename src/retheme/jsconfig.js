// String literals in a JS config file (tailwind.config.*), each with the
// object-key path that leads to it. The file is never run: a repo's config
// is untrusted code, so it is read as text and only its literal strings are
// replaced, in place.
//
//   literals(text) -> [{ path: ['theme','extend','colors','brand','500'], value, start, end }]
//   start/end bound the text between the quotes.

export function literals(text) {
  const s = String(text ?? '');
  const out = [];
  const stack = [];        // { key, array, index }
  let pending = null;      // a key waiting for its value
  let i = 0;
  const n = s.length;

  const path = () => {
    const p = [];
    for (const f of stack) { if (f.key != null) p.push(f.key); if (f.array) p.push(String(f.index)); }
    return p;
  };
  const nextNonSpace = (j) => { while (j < n && /\s/.test(s[j])) j++; return j; };

  while (i < n) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '/') { const e = s.indexOf('\n', i); i = e < 0 ? n : e; continue; }
    if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '`') {
      // Template literals may hold ${} code: skipped whole, never rewritten.
      let j = i + 1;
      while (j < n && s[j] !== '`') j += s[j] === '\\' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && s[j] !== c && s[j] !== '\n') j += s[j] === '\\' ? 2 : 1;
      const value = s.slice(i + 1, j);
      const after = nextNonSpace(j + 1);
      if (s[after] === ':' && !stack[stack.length - 1]?.array) pending = value;
      else out.push({ path: [...path(), ...(pending != null ? [pending] : [])], value, start: i + 1, end: j });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      let j = i;
      while (j < n && /[\w$]/.test(s[j])) j++;
      const word = s.slice(i, j);
      const after = nextNonSpace(j);
      if (s[after] === ':' && s[after + 1] !== ':' && !stack[stack.length - 1]?.array) pending = word;
      i = j;
      continue;
    }
    if (/\d/.test(c)) {
      let j = i;
      while (j < n && /[\d.]/.test(s[j])) j++;
      const after = nextNonSpace(j);
      if (s[after] === ':' && !stack[stack.length - 1]?.array) pending = s.slice(i, j);
      i = j;
      continue;
    }
    if (c === '{') { stack.push({ key: pending, array: false }); pending = null; i++; continue; }
    if (c === '[') { stack.push({ key: pending, array: true, index: 0 }); pending = null; i++; continue; }
    if (c === '(') { stack.push({ key: pending, array: false, call: true }); pending = null; i++; continue; }
    if (c === '}' || c === ']' || c === ')') { stack.pop(); pending = null; i++; continue; }
    if (c === ',') {
      const top = stack[stack.length - 1];
      if (top?.array) top.index++;
      pending = null;
      i++;
      continue;
    }
    i++;
  }
  return out;
}
