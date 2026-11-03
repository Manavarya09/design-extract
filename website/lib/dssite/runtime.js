// The small amount of behaviour a docs site needs: the light/dark toggle and
// the search box. Everything else is plain HTML and CSS. `boot` is
// self-contained on purpose (it references nothing outside itself), so the ZIP
// export can ship the very same code as assets/site.js via boot.toString().
// Safe to call again after the page content is replaced: listeners are added once.

export function boot() {
  var KEY = 'ds-theme';
  function root() { return document.querySelector('.ds-root'); }
  function applySaved() {
    var r = root();
    if (!r) return;
    try {
      var saved = window.localStorage.getItem(KEY);
      if (saved === 'light' || saved === 'dark') r.setAttribute('data-theme', saved);
    } catch (e) { /* storage can be blocked; the default theme is fine */ }
  }
  applySaved();
  if (window.__dsBooted) return;
  window.__dsBooted = true;

  function entries() {
    var el = document.getElementById('ds-search-data');
    if (!el) return [];
    try { return JSON.parse(el.textContent || '[]'); } catch (e) { return []; }
  }
  function box() { return document.getElementById('ds-results'); }
  function close() {
    var b = box();
    if (b) { b.hidden = true; b.textContent = ''; }
  }
  function search(q) {
    var b = box();
    if (!b) return;
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { close(); return; }
    var hits = entries().filter(function (e) {
      return words.every(function (w) { return e.t.indexOf(w) !== -1; });
    }).slice(0, 8);
    b.textContent = '';
    if (!hits.length) {
      var none = document.createElement('li');
      none.setAttribute('role', 'option');
      none.textContent = 'No matches';
      none.style.padding = '8px 12px';
      b.appendChild(none);
    }
    hits.forEach(function (h) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      var a = document.createElement('a');
      a.href = h.u;
      a.textContent = h.h;
      var s = document.createElement('small');
      s.textContent = h.p;
      a.appendChild(s);
      li.appendChild(a);
      b.appendChild(li);
    });
    b.hidden = false;
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ds-theme]') : null;
    if (t) {
      var r = root();
      if (!r) return;
      var cur = r.getAttribute('data-theme')
        || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = cur === 'dark' ? 'light' : 'dark';
      r.setAttribute('data-theme', next);
      try { window.localStorage.setItem(KEY, next); } catch (err) { /* ignore */ }
      return;
    }
    if (!(e.target && e.target.closest && e.target.closest('.ds-search'))) close();
  });
  document.addEventListener('input', function (e) {
    if (e.target && e.target.matches && e.target.matches('[data-ds-search]')) search(e.target.value);
  });
  document.addEventListener('keydown', function (e) {
    var inField = e.target && e.target.matches && e.target.matches('input, textarea, select');
    if (e.key === '/' && !inField && !e.metaKey && !e.ctrlKey) {
      var q = document.querySelector('[data-ds-search]');
      if (q) { e.preventDefault(); q.focus(); }
    } else if (e.key === 'Escape') {
      close();
    } else if (e.key === 'ArrowDown' && e.target && e.target.matches && e.target.matches('[data-ds-search]')) {
      var first = document.querySelector('#ds-results a');
      if (first) { e.preventDefault(); first.focus(); }
    }
  });
}
