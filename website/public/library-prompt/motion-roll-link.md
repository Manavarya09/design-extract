Build a React interface motion called `RollLink`: "Rolling link".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-roll-link.json
```

It writes `components/motion/roll-link.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

On hover or focus each letter of a link slides up out of a mask as a second copy rises into its place, one letter after another, so a wave runs along the word.

## How it works

Moving away rolls it back the same way. Only translate moves, in CSS transitions, so it turns round mid-roll from where each letter is. Screen readers get the word once, as plain text. With reduced motion the letters stay still and the link is underlined instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `RollLink`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RollLinkProps = {
  /** The link's text. */
  children: string
  href: string
  /** Milliseconds each letter takes to roll. */
  duration?: number
  /** Milliseconds between one letter setting off and the next. */
  stagger?: number
  /** The curve, as CSS. */
  easing?: string
  className?: string
} & Omit<React.ComponentProps<"a">, "children" | "href">
```

Defaults, when a prop is left out:

- `RollLink`: `duration = 600`, `stagger = 18`, `easing = "cubic-bezier(0.16, 1, 0.3, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Roll, ms): a number from 150 to 1400 in steps of 25. Default 600.
- `stagger` (Between letters, ms): a number from 0 to 60 in steps of 2. Default 18.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.16, 1, 0.3, 1)".

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Each letter rolls**: 600ms with `cubic-bezier(0.16, 1, 0.3, 1)`. Starts from: at rest; its copy one line below. Why: Common practice for navigation on studio and shop sites: around 600ms on an exponential ease-out, 15 to 25ms apart, which is long for a hover and right for a few large links seen now and then.

The same timing, written as CSS, for reference:

```css
/* <a class="roll"><span class="mask"><span class="letter" data-letter="S" style="--i: 0">S</span>...</span></a> */
.roll .mask { display: inline-flex; overflow: hidden; line-height: 1.15; }
.roll .letter {
  position: relative;
  transition: translate 600ms cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(var(--i) * 18ms);
}
.roll .letter::after {
  content: attr(data-letter);
  position: absolute;
  top: 1.35em;
  left: 0;
}
.roll:hover .letter,
.roll:focus-visible .letter { translate: 0 -1.35em; }
@media (prefers-reduced-motion: reduce) {
  .roll .letter { transition: none; translate: none !important; }
  .roll:hover, .roll:focus-visible { text-decoration: underline; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The letters do not move. The link is underlined on hover and focus instead.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<RollLink {...feel} href={…}>
```

## Keyboard and screen readers

A real link. Screen readers get its text once, as plain text; the rolling letters are hidden from them. Keyboard focus rolls it as hover does, and shows a focus ring. Nothing takes focus.

## Done when

- The file exports `RollLink` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
