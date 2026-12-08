Build a React animated effect called `ChangelogTimeline`: "Changelog timeline".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/changelog-timeline.json
```

It writes `components/effects/changelog-timeline.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A What's new section: a hairline fills as you scroll with a glowing dot at its tip, and each release slides in as the dot reaches it. Months stick beside them on wide screens.

## How it works

On wide screens the month of each release sticks beside it while it is read. It follows the nearest scrolling ancestor, so it works inside a panel as well as on the page. With reduced motion the line is full and every release is simply there.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ChangelogTimeline`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ChangelogTimelineProps = {
  /** How many releases to show, newest first: 3 to 6. */
  count?: number
  /** A soft glow on the filled line and its travelling dot. */
  glow?: boolean
  /** How each release arrives when the line reaches it. */
  entrance?: "slide" | "fade" | "rise"
  /** The colour of the filled line, the dot and the reached markers. Any CSS colour. */
  accent?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `ChangelogTimeline`: `count = 5`, `glow = true`, `entrance = "slide"`, `accent = "var(--primary)"`

## Settings

Each of these is a prop, with this range and default:

- `count` (Releases): a number from 3 to 6 in steps of 1. Default 5.
- `glow` (Glow on the line): true or false. Default true.
- `entrance` (Entrance): one of "slide", "fade", "rise". Default "slide".
- `accent` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ChangelogTimeline {...props} className="pb-48" />
```

## Keyboard and screen readers

A real heading, then an ordered list of releases, each with its own heading, date and text. The line, the dot and the small product sketches are decoration and hidden from screen readers. With reduced motion the line is full and every release is shown at once.

## Done when

- The file exports `ChangelogTimeline` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
