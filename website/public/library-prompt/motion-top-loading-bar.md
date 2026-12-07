Build a React interface motion called `TopLoadingBar`: "Top loading bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A thin bar along the top while the next page loads: quickly to about 30%, then creeping ever slower toward 90%. When the page arrives it finishes in 200ms and fades.

## How it works

A thin bar along the top edge while the next page loads. Nobody knows how long the load will take, so the bar does not pretend to: it runs quickly to about 30%, then creeps ever more slowly toward 90% and waits there. When the page arrives it finishes the distance in 200ms and fades. It is one CSS transition on scale with a linear() curve for the creep, so finishing early carries on from wherever the bar is. The bar is in the page only while it is wanted. Place it with a class: it sits at the top of its nearest positioned parent, or add "fixed" for the whole page. With reduced motion nothing creeps: a full-width bar breathes in opacity until the page is in.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TopLoadingBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** True while the next page is loading. */
  loading: boolean
  /** Milliseconds the creep to 90% is spread over. About 30% is reached in the first 6% of it. */
  crawl?: number
  /** Milliseconds the bar takes to finish once the page has arrived. */
  duration?: number
  /** Milliseconds the finished bar takes to fade. */
  exitDuration?: number
  /** The bar's name for screen readers. */
  label?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `crawl` (Creep, ms): a number from 2000 to 12000 in steps of 500. Default 5000.
- `duration` (Finish, ms): a number from 50 to 800 in steps of 10. Default 200.
- `exitDuration` (Fade, ms): a number from 50 to 800 in steps of 10. Default 200.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Creep to 90%**: 5000ms with `linear(0, 0.2 2%, 0.333 6%, 0.453 12%, 0.589 20%, 0.724 30%, 0.843 42%, 0.932 56%, 0.983 72%, 1)`. Why: The NProgress idiom, with a curve written for the library: a third of the way in the first 300ms so the press is answered, then slower and slower so the bar never claims to be nearly done.
- **Finish**: 200ms with `ease-out`. Why: Common practice: complete in 200ms, Material 3's short4 duration, from wherever the bar has got to.
- **Fade**: 200ms with `linear`. Why: Common practice: the full bar is seen for a moment, then fades in 200ms.

The same timing, written as CSS, for reference:

```css
.loading-bar {
  position: fixed; inset: 0 0 auto; height: 2px;
  transform-origin: left;
  scale: 0 1; opacity: 0;
  transition: none; /* back to the start out of sight */
}
.loading-bar[data-state="loading"] {
  scale: 0.9 1; opacity: 1;
  transition: scale 5000ms linear(0, 0.2 2%, 0.333 6%, 0.453 12%, 0.589 20%, 0.724 30%, 0.843 42%, 0.932 56%, 0.983 72%, 1);
}
.loading-bar[data-state="done"] {
  scale: 1 1; opacity: 0;
  transition: scale 200ms ease-out, opacity 200ms linear 200ms;
}
/* Remove data-state when the opacity transition ends. */
@media (prefers-reduced-motion: reduce) {
  .loading-bar[data-state] { scale: 1 1; transition: opacity 150ms linear; }
  .loading-bar[data-state="loading"] { animation: breathe 1600ms ease-in-out infinite; }
}
@keyframes breathe { 50% { opacity: 0.35; } }
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing creeps. A full-width bar breathes in opacity while the page loads and leaves with a fade of 150ms or less.

## Keyboard and screen readers

A progressbar with a name and no value, which is how a wait of unknown length is said; it is in the page only while loading. The demo marks the loading region aria-busy and says in a status line which page is coming. Focus stays on the link.

## Done when

- The file exports `TopLoadingBar` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
