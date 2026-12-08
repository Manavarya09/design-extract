Build a React interface motion called `CardToPage`: "Card to page".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-card-to-page.json
```

It writes `components/motion/card-to-page.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card in a list grows into the full detail view and returns to its place. The card's own content fades first, the detail after; only clip-path, transform and opacity move.

## How it works

A list of cards where one grows into the full detail view and goes back to its place (a container transform). The page is drawn at its full size from the start and uncovered: its edge and its face are two layers cut to the card's box with clip-path, and the cut opens to the whole view, so the border stays one pixel and the corners stay round at every size. The content rides with the card's top left corner and is never scaled. What only the card shows fades out first, and the detail fades in after it. Close it mid-flight and it turns round from where it is. Focus moves into the page when a person opens it and returns to the card when they close it; Escape closes. With reduced motion the page fades in and out in place.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `CardToPage`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CardPageItem = {
  id: string
  title: string
  /** One line under the title. */
  line: string
  /** Something small before the title, such as initials. */
  lead?: React.ReactNode
  /** What the page shows under the heading. */
  detail: React.ReactNode
}

export type CardToPageProps = {
  items: CardPageItem[]
  /** The open card's id, when you hold the state yourself. */
  value?: string | null
  onValueChange?: (id: string | null) => void
  /** Milliseconds the card takes to become the page. */
  duration?: number
  /** Milliseconds the page takes to become the card again. Keep it under the way in. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Milliseconds the outgoing content takes to fade; the incoming content waits that long. */
  swap?: number
  /** What the button that returns to the list says. */
  backLabel?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `CardToPage`: `duration = 350`, `exitDuration = 260`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `swap = 90`, `backLabel = "Back"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Open, ms): a number from 120 to 1000 in steps of 10. Default 350.
- `exitDuration` (Close, ms): a number from 80 to 1000 in steps of 10. Default 260.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".
- `swap` (Content swap, ms): a number from 0 to 300 in steps of 10. Default 90.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Card to page**: 350ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Material 3 container transform: 300 to 500ms on the standard curve, toward the short end because the page here is a panel and not a whole screen.
- **Page to card**: 260ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Material's container transform returns in about three quarters of the way in.
- **Outgoing content**: 90ms with `cubic-bezier(0.3, 0, 1, 1)`. Why: Material 3 fade through inside a container transform: what is leaving fades in the first 90ms and what is arriving fades in after it.

The same timing, written as CSS, for reference:

```css
/* The View Transitions API: the card and the page share one name, and the
   browser grows one into the other. Change the page inside
   document.startViewTransition(() => show(page)). */
.card.is-opening, .page { view-transition-name: visit; }
::view-transition-group(visit) {
  animation-duration: 350ms;
  animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
}
::view-transition-old(visit) { animation: 90ms cubic-bezier(0.3, 0, 1, 1) both fade-out; }
::view-transition-new(visit) { animation: calc(350ms - 90ms) cubic-bezier(0, 0, 0, 1) 90ms both fade-in; }
@keyframes fade-out { to { opacity: 0; } }
@keyframes fade-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(visit) { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The page fades in over the list and fades out again, in 120ms, with no travel.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CardToPage {...feel} items={items} value={open} onValueChange={setOpen} />
```

## Keyboard and screen readers

Each card is a button. Opening one moves focus to the Back button of the page, which is a region named by its heading; the list behind it is inert. Back or Escape closes it and focus returns to the card.

## Done when

- The file exports `CardToPage` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
