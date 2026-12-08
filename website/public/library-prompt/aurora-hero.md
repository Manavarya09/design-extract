Build a React animated effect called `AuroraHero`: "Aurora hero".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/aurora-hero.json
```

It writes `components/effects/aurora-hero.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A launch hero with curtains of light drifting behind a very large headline, an email sign-up and three proof chips. The light leans toward the pointer.

## How it works

A hero for a product launch: curtains of light drift slowly across the top of the section behind a very large headline, with a one-line lede, an email sign-up and three small proof chips underneath. The curtains lean toward the pointer and brighten around it. On a dark page the light is added to the page; on a light page it tints it. Grain keeps the light from banding. Without WebGL, and on the server, it is a still CSS picture in the same colours. With reduced motion one still frame is drawn.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `AuroraHero`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type AuroraHeroProps = {
  /** The headline. Short is better: it is set very large. */
  headline?: string
  /** One line under the headline. */
  lede?: string
  /** A small announcement above the headline, after a "New" tag. Empty leaves it out. */
  eyebrow?: string
  /** Label of the sign-up button. */
  cta?: string
  /** Three short facts shown as chips under the form. */
  proof?: string[]
  /** Brightness of the light, 0 to 1.5. */
  intensity?: number
  /** How fast the curtains drift. 1 is slow. */
  speed?: number
  /** How strongly the light leans toward the pointer, 0 to 1. */
  pull?: number
  /** The main colour of the light. The second is always var(--ring). */
  color?: string
  /** Film grain over the light, 0 to 1. */
  grain?: number
  /** Called with the address when the form is sent. */
  onSubmit?: (email: string) => void
  className?: string
}
```

Defaults, when a prop is left out:

- `AuroraHero`: `headline = "Every incident, already explained."`, `eyebrow = "Deploy diffs inside every alert"`, `cta = "Get started"`, `proof = DEFAULT_PROOF`, `intensity = 1`, `speed = 1`, `pull = 0.5`, `color = "var(--primary)"`, `grain = 0.35`

## Settings

Each of these is a prop, with this range and default:

- `headline` (Headline): text. Default "Every incident, already explained.".
- `intensity` (Light): a number from 0 to 1.5 in steps of 0.05. Default 1.
- `speed` (Speed): a number from 0 to 3 in steps of 0.1. Default 1.
- `pull` (Pointer pull): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `color` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `grain` (Grain): a number from 0 to 1 in steps of 0.05. Default 0.35.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<AuroraHero {...props} className={…} />
```

## Keyboard and screen readers

The light is a canvas hidden from screen readers. The headline is a real h1, the email field has a label, and a sent address is announced politely. With reduced motion one still frame is drawn and the pointer does not move it. Without WebGL it shows still gradients in the same colours.

## Done when

- The file exports `AuroraHero` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
