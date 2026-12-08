Build a React interface motion called `InlineMessage`: "Inline message".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-inline-message.json
```

It writes `components/motion/inline-message.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A form error opens under its field, growing from no height as its words fade in, and closes faster. A changed message swaps in place; nothing shifts as you type.

## How it works

The line under a form field that says what is wrong with it. When the message changes while it is open the words are swapped where they stand: nothing closes, reopens or shifts as the person types. While it closes it keeps the words it had. CSS only: a grid row going from 0fr to 1fr, so the height never has to be measured, and it turns round mid-flight. This one animates a layout property, and the meta file says so: the fields below belong to the form, not to this component, so there is nothing of its own to move with a transform, and the row is a single line of text. With reduced motion the row is its full height at once and the words fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `InlineMessage`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type InlineMessageProps = {
  /** The id the field points at with aria-describedby. */
  id: string
  /** What is wrong, or nothing when the field is fine. */
  message?: string | null
  /** Milliseconds to open. */
  duration?: number
  /** Milliseconds to close. Keep it under the opening. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out. */
  easing?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `InlineMessage`: `duration = 180`, `exitDuration = 130`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Open, ms): a number from 60 to 600 in steps of 10. Default 180.
- `exitDuration` (Close, ms): a number from 40 to 600 in steps of 10. Default 130.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a key. Hold to these values; they are the point of the piece.

- **Open**: 180ms with `ease-out`. Starts from: no height, opacity 0. Why: Common practice: a one-line message opens in 150 to 200ms on an ease-out, quick enough to feel like an answer to the keypress.
- **Close**: 130ms with `ease-out`. Starts from: its height, opacity 1. Why: About 70% of the opening, as Material shortens its exits.

The same timing, written as CSS, for reference:

```css
.message {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 130ms ease-out;
}
.message > * {
  min-height: 0;
  overflow: hidden;
  opacity: 0;
  transition: opacity 130ms ease-out;
}
.message[data-state="open"] { grid-template-rows: 1fr; transition-duration: 180ms; }
.message[data-state="open"] > * { opacity: 1; transition-duration: 180ms; }
@media (prefers-reduced-motion: reduce) {
  .message { transition: none; }
}
```

## Motion rules

- This one is about layout, so it may animate size; keep everything else to transform, opacity, filter and clip-path.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The row is its full height at once and the words fade in, in 150ms at most.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<InlineMessage {...feel} id={…} message={message} />
```

## Keyboard and screen readers

The message sits in a polite live region that is always in the page, so it is announced when it arrives, and the field points at it with aria-describedby and aria-invalid. Focus stays in the field. The error is told by an icon and words, not by colour.

## Done when

- The file exports `InlineMessage` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
