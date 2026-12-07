// "Describe what you need": finds library items from a loose description in
// a person's own words. Nobody types "bottom sheet"; they type "the thing
// that slides up from the bottom on phones". So the search does four things
// a plain filter does not:
//
//   drops the filler      "i want like a thingy that kinda ..."
//   stems                 "sliding", "slides", "slid" are one word
//   knows how people talk a thesaurus of the ways UI gets described: popup,
//                         modal and dialog are one idea; so are wiggle and
//                         shake, spinny and spinner, burger and menu
//   forgives typos        "accordian", "carousell", "tooltop"
//
// Then it ranks with a weighted BM25: a hit in the name counts most, then the
// group, then the description. Pure and small, so it runs in the browser on
// every keystroke with no server.

const STOP = new Set(`a an the and or but if so of to in on at by for from with without into onto over under up down out off as is are was were be been being am do does did done have has had having i me my we our you your it its this that these those there here they them their he she his her what which who whom when where why how can could would should will shall may might must need needs want wants wanna gonna got get gets like kinda sorta kind sort type just really very quite pretty some any something anything thing things thingy thingie stuff one ones looks look looking seems maybe please pls plz bro man dude yeah ok okay basically actually literally make makes made see lets let give gimme find me component components element widget ui ux cool nice good best fancy crazy awesome sick dope clean simple little big small bit lot lots many much more most also too then than not no dont cant im ive its thats whats etc via per each every all both either neither own same other another such only ever never always often sometimes use uses used using goes go going come comes coming put puts take takes`.split(/\s+/));

// Light stemming: enough to fold plurals and verb endings together.
export function stem(word) {
  let w = word;
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && w.endsWith('sses')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 5 && w.endsWith('ly')) w = w.slice(0, -2);
  // "spinny", "bouncy", "wiggly": the adjective people make up from the verb.
  if (w.length > 4 && w.endsWith('y') && !/[aeiou]/.test(w[w.length - 2])) w = w.slice(0, -1);
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1);
  if (w.length > 3 && w[w.length - 1] === w[w.length - 2] && !/[aeiou]/.test(w[w.length - 1])) w = w.slice(0, -1);
  return w;
}

export const words = (text) => String(text || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
export const terms = (text) => words(text).filter((w) => !STOP.has(w) && (w.length > 1 || /\d/.test(w))).map(stem);

// The ways people say the same thing. One line is one idea.
const IDEAS = `
dialog modal popup lightbox alert confirm prompt overlay
popover dropdown flyout menu picker select combobox options
tooltip hint tip hovercard infotip
drawer sidebar sidepanel offcanvas sheet panel slideout
bottomsheet sheet actionsheet tray pullup
toast snackbar notification notify alert banner message flash
accordion collapse collapsible expand expander disclosure faq toggle fold unfold
tab tabs segmented switcher pills
carousel slider slideshow gallery swiper deck
navbar navigation nav header topbar menubar menu
menu hamburger burger fullscreen takeover
footer bottom
hero landing banner headline masthead above fold intro splash
pricing price plan plans tier subscription billing cost
testimonial review quote praise feedback rating star
login signin signup register auth account password onboarding welcome
form input field textbox textarea entry
checkbox tick check toggle
switch toggle onoff
radio choice option
button cta action press click tap
card tile box panel
table grid datagrid rows columns spreadsheet list
list feed rows items stack
avatar profile user picture initial person
badge chip tag label pill status
progress progressbar loader loading bar percent meter gauge
spinner loader loading spin spinny busy wait throbber
skeleton placeholder shimmer loading ghost
counter count number digit odometer ticker tally stat metric countup
chart graph plot bar line pie donut ring visualization dataviz analytics
calendar date datepicker schedule day month agenda booking appointment timeline
search find lookup query command palette spotlight cmdk
stepper wizard step steps multistep onboarding progress
breadcrumb trail path
pagination pager page dots
upload dropzone file attach drag
drag drop reorder sort sortable rearrange move
swipe dismiss fling throw flick gesture
scroll parallax sticky pinned pin scrolling scrollytelling
reveal appear enter entrance fade show uncover wipe unveil intro
exit leave disappear hide dismiss close out
hover mouseover pointer cursor point
magnetic magnet attract follow cursor
text type typography heading headline title word letter character line
typewriter typing typed type terminal
marquee ticker scroller scrolling tape infinite loop
glow shine shimmer sparkle gleam light sweep sheen
gradient mesh aurora blob colour color blur
particle particles dots stars snow confetti burst firework sparks
wave ripple water liquid fluid ink
shake wiggle jiggle wobble error invalid wrong buzz
bounce spring bouncy elastic rubber jelly boing
smooth slow cinematic elegant luxury premium expensive editorial award
fast snappy quick instant
zoom scale grow enlarge magnify shrink
flip rotate spin turn tilt 3d perspective
slide slid translate move shift glide
morph transform shape change transition
stagger cascade sequence oneafteranother wave delay
image picture photo photograph img media thumbnail cover
video player media playback
music audio song player podcast playlist album
map location place pin address
chat message messaging conversation bubble inbox dm
email mail inbox newsletter subscribe
cart bag basket checkout shop store ecommerce product buy purchase order
payment pay card wallet bank money finance balance transaction
fitness health workout activity steps ring habit tracker
food recipe restaurant delivery meal order
travel flight trip booking hotel boarding ticket
settings preferences options config profile account
dashboard overview home summary analytics admin
empty state blank nothing zero placeholder
error fail failure broken 404 offline
success done complete confirmed check tick celebrate
phone mobile app ios android screen native
website page site web section landing marketing
dark night black
light day white
globe world earth planet map
logo brand cloud partner trusted customers
feature features benefit grid bento
cta calltoaction signup banner conversion
team people members staff about
blog article post journal news story
timeline history roadmap changelog steps
comparison compare versus table plans
stat stats number metric kpi figure
divider separator line rule
background backdrop wallpaper canvas shader pattern
border outline stroke edge frame
shadow depth elevation lift float
focus ring keyboard a11y accessibility
copy clipboard copied
theme toggle mode switcher appearance
language locale currency
sheet page transition route navigate change swap
`.trim().split('\n').map((line) => line.trim().split(/\s+/).map(stem));

const RELATED = new Map();
for (const idea of IDEAS) for (const w of idea) { if (!RELATED.has(w)) RELATED.set(w, new Set()); for (const o of idea) if (o !== w) RELATED.get(w).add(o); }

// Two-word things people write as one, and the other way round.
const JOIN = [['bottom', 'sheet', 'bottomsheet'], ['pop', 'up', 'popup'], ['drop', 'down', 'dropdown'], ['side', 'bar', 'sidebar'], ['nav', 'bar', 'navbar'], ['sign', 'in', 'signin'], ['log', 'in', 'login'], ['sign', 'up', 'signup'], ['count', 'up', 'countup'], ['on', 'off', 'onoff'], ['call', 'action', 'calltoaction'], ['date', 'picker', 'datepicker'], ['progress', 'bar', 'progressbar'], ['full', 'screen', 'fullscreen'], ['hover', 'card', 'hovercard'], ['one', 'after', 'oneafteranother'], ['tool', 'tip', 'tooltip'], ['slide', 'out', 'slideout'], ['pull', 'up', 'pullup']];

const KIND_WORDS = { sound: ['sound', 'sounds', 'audio', 'sfx', 'beep', 'chime', 'ding', 'ping', 'noise', 'hear'], app: ['mobile', 'app', 'ios', 'android', 'native'], motion: ['motion', 'transition', 'smooth', 'slow', 'slowly', 'easing', 'spring', 'cinematic'], fx: ['effect', 'background', 'shader', 'particles'], ui: ['section', 'website', 'landing'] };

// What people call a thing when they do not know its name. By slug; read as
// part of the item, weighted just under its name.
export const ALIASES = {
  'motion-bottom-sheet': 'slides up from the bottom on phones, pull up panel, action sheet, tray, mobile drawer from below',
  drawer: 'side panel that comes in from the edge, off-canvas',
  'motion-side-drawer': 'panel slides in from the side, off-canvas menu, slide-out',
  dialog: 'modal, popup, pop-up window, are you sure, confirm box, alert',
  'motion-dialog': 'modal opening, popup appears, are you sure box, confirm animation',
  'motion-nested-dialog': 'popup on top of a popup, second modal',
  'motion-lightbox': 'click a picture to see it big, enlarge photo, image viewer, zoom photo full screen',
  toast: 'little message in the corner, saved notice, snackbar, notification popup',
  'motion-toast': 'little message slides in at the corner, saved notice, snackbar',
  'motion-toast-stack': 'several notifications piled up, stacked messages',
  'motion-spinner': 'spinny loading thing, loading circle, loader, wheel that turns while waiting, throbber',
  'motion-circular-progress': 'loading ring that fills, percent circle',
  'motion-button-loading': 'button shows it is working, submit button spinner, saving button',
  'motion-skeleton-to-content': 'grey placeholder blocks before content loads, shimmer loading',
  skeleton: 'grey placeholder blocks while loading, shimmer, ghost content',
  'motion-line-reveal': 'text shows up line by line, headline slides up from a mask, fancy text entrance, award site heading',
  'staggered-text': 'letters or words come in one after another, text animates in',
  'typed-line': 'typewriter, text types itself out, terminal typing',
  'motion-streaming-text': 'text appears like an AI answer, chat reply typing out word by word',
  'decode-text': 'scrambled letters that settle, hacker text, matrix decode',
  'counting-number': 'numbers that count up, stat ticks up to its value, odometer',
  'flip-counter': 'airport style number flip, countdown clock digits',
  'flap-board': 'airport departure board letters, split flap',
  'motion-image-reveal': 'picture uncovers itself, photo wipes in, curtain over an image',
  'motion-rise-in': 'things float up one after another when the page loads, staggered entrance',
  'motion-slow-settle': 'hero picture slowly zooms out and settles, cinematic intro',
  'motion-parallax': 'picture moves slower than the page when you scroll, depth on scroll',
  'motion-scroll-grow': 'image grows to fill the screen as you scroll, expanding video on scroll',
  'motion-pinned-chapters': 'page sticks while content changes as you scroll, scrollytelling, sticky story sections',
  'motion-smooth-scroll': 'buttery scrolling, eased wheel, inertia scroll like award sites, lenis style',
  'motion-roll-link': 'link text rolls up and is replaced on hover, menu link hover',
  'motion-zoom-card': 'image zooms slowly inside its frame on hover, product card hover',
  'motion-fill-button': 'button fills with colour on hover, liquid hover, colour floods the button',
  'motion-hold-to-confirm': 'press and hold to delete, keep it pressed to confirm',
  'motion-menu-overlay': 'burger menu that covers the whole screen, fullscreen navigation, hamburger takeover',
  'motion-stack-transition': 'page changes like cards stacking, next page slides over the old one',
  'motion-gallery-swap': 'one picture wipes to the next, slideshow change, image transition',
  'motion-error-shake': 'wiggle when the password is wrong, field shakes on a mistake, no gesture',
  'motion-switch': 'toggle, on off switch, bouncy toggle',
  'motion-checkbox': 'tick draws itself, check mark animation',
  'motion-success-state': 'green tick when done, it worked, check mark after saving',
  'motion-copy-confirmed': 'copied to clipboard feedback, copy button turns into a tick',
  'motion-pull-to-refresh': 'drag the list down to reload',
  'motion-swipe-actions': 'swipe a row to delete or archive, mail style row swipe',
  'motion-swipe-away': 'flick a card or notification off the screen',
  'motion-drag-reorder': 'drag stuff to rearrange, sortable list, move rows up and down',
  'motion-height-auto': 'box grows to fit its content smoothly, animate to auto height, show more',
  'motion-card-to-page': 'card opens into a full page, shared element, app store style expand',
  'motion-segmented-pill': 'pill slides between options, sliding tab background',
  'motion-nav-marker': 'underline slides to the active tab, moving indicator',
  'motion-top-loading-bar': 'thin bar at the top while a page loads, youtube style loading line',
  'motion-hide-on-scroll': 'header hides when you scroll down and comes back when you scroll up',
  'motion-shrinking-header': 'big title shrinks into the bar as you scroll',
  'motion-scroll-progress': 'reading progress line at the top',
  'motion-floating-label': 'placeholder moves up when you type, material input label',
  'motion-ripple': 'circle spreads from where you tap, material ink',
  'motion-hover-lift': 'card rises a little on hover, shadow grows',
  'motion-tooltip': 'small label on hover, hint bubble',
  tooltip: 'small label on hover, hint bubble, info tip',
  'command-palette': 'cmd k search box, spotlight, quick actions',
  accordion: 'questions that open and close, expand and collapse rows, faq',
  faq: 'questions and answers that open, accordion',
  tabs: 'switch between views, tabbed panels',
  combobox: 'dropdown you can type in, autocomplete, searchable select',
  'date-picker': 'calendar popup to choose a day',
  'file-upload': 'drag files here, drop zone, attach a document',
  'data-table': 'spreadsheet style rows and columns, sortable table, admin list',
  'stat-cards': 'big numbers at the top of a dashboard, kpi tiles, dashboard figures',
  'chart-card': 'graph in a box, line chart, bar chart, dashboard graphs',
  'sidebar-shell': 'app layout with a menu on the left, dashboard frame',
  'pricing-table': 'plans and prices, monthly yearly switch, tiers',
  'billing-card': 'current plan and invoices, subscription settings',
  'sign-in': 'login form, email and password',
  'sign-up': 'register form, create an account',
  'mobile-sign-in': 'login screen for an app',
  'mobile-create-account': 'register screen for an app, sign up',
  'mobile-welcome': 'first screen of an app, onboarding intro, splash with get started',
  'hero-product': 'top of a landing page with a screenshot, big headline and buttons',
  'hero-signup': 'top of a landing page with an email box, waitlist',
  'logo-row': 'trusted by logos, customer logos strip',
  'testimonial-wall': 'lots of customer quotes, wall of love, reviews grid',
  'cta-band': 'big sign up strip near the bottom, final call to action',
  navbar: 'top menu, header with links, burger on phones',
  footer: 'bottom of the page links',
  ticker: 'scrolling strip of logos or words, marquee, infinite sideways scroll',
  'card-carousel': 'cards you swipe sideways, slider of cards',
  'meteor-shower': 'shooting stars background, night sky, falling stars',
  'particle-web': 'connected dots background, constellation, network of points',
  'warp-tunnel': 'flying through stars, hyperspace, star field moving toward you',
  'character-rain': 'matrix falling letters, code rain',
  'gradient-drift': 'soft moving colours background, aurora, mesh gradient, blobs',
  'pointer-glow': 'light follows the mouse, spotlight under the cursor',
  'pointer-trail': 'trail behind the cursor',
  'magnetic-pull': 'button sticks to the cursor, magnetic button',
  'leaning-card': 'card tilts toward the mouse, 3d tilt',
  'travelling-border': 'light runs around the edge of a card, animated border',
  'light-sweep': 'shine passes across text, shimmer text',
  'glitch-text': 'broken tv text, distorted heading',
  'dot-globe': 'spinning world made of dots, earth',
  'magnifying-dock': 'mac style dock that grows under the mouse',
  'stacking-cards': 'cards pile on top of each other as you scroll',
  'scroll-entrance': 'things fade in when you scroll to them, reveal on scroll',
  'click-burst': 'confetti or sparks when you click, celebrate',
  'word-swap': 'one word in a sentence keeps changing, rotating words',
  'mobile-money-home': 'banking app home, balance and spending, fintech dashboard',
  'mobile-wallet-cards': 'bank cards stack, credit card screen, freeze card',
  'mobile-send-money': 'transfer screen, pay a friend, amount keypad',
  'mobile-fitness-today': 'activity rings, workout dashboard, calories',
  'mobile-habit-tracker': 'streaks, daily habits, heat map of days',
  'mobile-sleep-report': 'sleep stages chart, how I slept',
  'mobile-now-playing': 'music player, song screen with cover and controls',
  'mobile-boarding-pass': 'flight ticket, airline pass with bar code',
  'mobile-smart-home': 'thermostat dial, lights and devices, home control',
  'mobile-calendar-day': 'schedule for the day, agenda timeline, events',
  'mobile-chat-thread': 'messages conversation, bubbles, whatsapp style',
  'mobile-chat-list': 'list of conversations, messages inbox',
  'mobile-food-home': 'food delivery home, restaurants list',
  'mobile-meal-detail': 'dish page, add to bag, food order item',
  'mobile-reading-home': 'books app, currently reading, library shelf',
  'mobile-product-detail': 'shop item page, size and colour, add to cart',
  'mobile-cart': 'shopping bag, basket',
  'mobile-checkout': 'pay screen, address and card',
  'mobile-order-tracking': 'where is my delivery, courier map, order status steps',
  'mobile-profile': 'user page, followers, photo grid, instagram style',
  'mobile-no-connection': 'offline screen, no internet',
  'mobile-verify-code': 'otp, six digit code, sms code boxes',
  'mobile-permission-prompt': 'allow notifications ask, location permission screen',
};

const trigrams = (w) => { const s = `  ${w} `; const out = new Set(); for (let i = 0; i < s.length - 2; i++) out.add(s.slice(i, i + 3)); return out; };
const dice = (a, b) => { let n = 0; for (const t of a) if (b.has(t)) n += 1; return (2 * n) / (a.size + b.size); };

const FIELDS = [['name', 4], ['alias', 2.4], ['group', 1.6], ['summary', 1.6], ['more', 0.6]];

/** Builds the index from the library's items: { slug, name, kind, group, summary, more? }. */
export function buildIndex(items) {
  const docs = items.map((item) => {
    const fields = {};
    let length = 0;
    for (const [field, weight] of FIELDS) {
      const counts = new Map();
      const list = terms(field === 'alias' ? ALIASES[item.slug] : item[field]);
      // The name and group as one word too: "bottom sheet" is also "bottomsheet".
      if (field === 'name' || field === 'alias') for (const [a, b, joined] of JOIN) if (list.includes(stem(a)) && list.includes(stem(b))) list.push(stem(joined));
      for (const t of list) counts.set(t, (counts.get(t) || 0) + 1);
      fields[field] = counts;
      length += list.length * weight;
    }
    return { item, fields, length };
  });
  const df = new Map();
  for (const d of docs) { const seen = new Set(); for (const [field] of FIELDS) for (const t of d.fields[field].keys()) seen.add(t); for (const t of seen) df.set(t, (df.get(t) || 0) + 1); }
  const vocab = [...df.keys()].map((t) => ({ t, g: trigrams(t) }));
  const avg = docs.reduce((n, d) => n + d.length, 0) / Math.max(docs.length, 1);
  return { docs, df, vocab, avg };
}

// The query as weighted terms: its own words, the ideas they belong to, and
// the nearest real word for anything misspelt.
export function expand(index, query) {
  const raw = terms(query);
  const list = [...raw];
  const plain = words(query);
  for (const [a, b, joined] of JOIN) for (let i = 0; i < plain.length - 1; i++) if (plain[i] === a && plain.slice(i + 1, i + 3).includes(b)) list.push(stem(joined));
  const out = new Map();
  // Each term remembers which of the person's words it stands for.
  let from = '';
  const origin = new Map();
  const add = (t, w) => { if (!out.has(t) || out.get(t) < w) { out.set(t, w); origin.set(t, from); } };
  for (const t of list) {
    from = t;
    let known = index.df.has(t) || RELATED.has(t);
    if (known) add(t, 1);
    else if (t.length >= 4) {
      // A typo: the closest words the library or the thesaurus actually has.
      const g = trigrams(t);
      const near = [...index.vocab, ...[...RELATED.keys()].filter((k) => !index.df.has(k)).map((k) => ({ t: k, g: trigrams(k) }))]
        .map((v) => ({ t: v.t, s: dice(g, v.g) }))
        .filter((v) => v.s >= 0.5 && Math.abs(v.t.length - t.length) <= 3)
        .sort((x, y) => y.s - x.s)
        .slice(0, 2);
      for (const v of near) { add(v.t, 0.75 * v.s + 0.2); for (const r of RELATED.get(v.t) || []) add(r, 0.3); known = true; }
      // A prefix still typed: "accor" finds "accordion".
      for (const v of index.vocab) if (v.t.startsWith(t)) add(v.t, 0.6);
    } else for (const v of index.vocab) if (v.t.startsWith(t) && t.length >= 2) add(v.t, 0.5);
    for (const r of RELATED.get(t) || []) add(r, 0.4);
  }
  out.origin = origin;
  out.asked = new Set(list);
  return out;
}

/** The best matches for a description, best first: [{ item, score, why }]. */
export function search(index, query, limit = 8) {
  const q = expand(index, query);
  if (!q.size) return [];
  // "for my phone", "background animation": a word for a kind leans toward that kind.
  const asked = new Set(terms(query));
  const leans = Object.entries(KIND_WORDS).filter(([, list]) => list.some((w) => asked.has(stem(w)))).map(([kind]) => kind);
  const N = index.docs.length;
  const k1 = 1.4;
  const b = 0.6;
  const results = [];
  for (const d of index.docs) {
    let score = 0;
    const why = [];
    const got = new Set();
    for (const [t, w] of q) {
      let tf = 0;
      for (const [field, weight] of FIELDS) tf += (d.fields[field].get(t) || 0) * weight;
      if (!tf) continue;
      const idf = Math.log(1 + (N - (index.df.get(t) || 0) + 0.5) / ((index.df.get(t) || 0) + 0.5));
      score += w * idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * d.length) / index.avg)));
      got.add(q.origin.get(t));
      if (d.fields.name.has(t) || d.fields.alias.has(t) || d.fields.summary.has(t)) why.push(t);
    }
    if (!score) continue;
    // Matching more of what was asked beats matching one word very well.
    score *= (got.size / q.asked.size) ** 1.5 * (1 + 0.25 * (got.size - 1));
    if (leans.includes(d.item.kind) || (leans.includes('ui') && d.item.kind === 'section')) score *= 1.3;
    results.push({ item: d.item, score, why });
  }
  results.sort((x, y) => y.score - x.score || x.item.name.localeCompare(y.item.name));
  const top = results[0]?.score || 0;
  return results.filter((r) => r.score >= top * 0.28).slice(0, limit);
}
