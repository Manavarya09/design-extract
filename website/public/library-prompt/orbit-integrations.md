Build a React animated effect called `OrbitIntegrations`: "Orbit integrations".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/orbit-integrations.json
```

It writes `components/effects/orbit-integrations.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An integrations section: the product mark at the centre of hairline rings, with drawn monogram badges circling at different speeds and pulses running inward.

## How it works

An integrations section: a heading, a short paragraph and a button on one side; on the other, the product's mark at the centre of two or three hairline rings, with integration badges circling it at different speeds and in alternating directions. Faint lines run from every badge to the centre with a small pulse travelling inward along each. Pointing at a badge eases the orbits to a stop and lights its line. The badges are drawn monogram tiles with names, not anyone's logo. With reduced motion the badges sit still in their places and nothing pulses.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `OrbitIntegrations`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OrbitIntegrationsProps = {
  /** How fast the badges go round. 1 is one slow turn of the inner ring in about 50 seconds. */
  speed?: number
  /** Number of rings, 2 or 3. */
  ringCount?: number
  /** Whether pointing at a badge stops the orbits. */
  pauseOnHover?: boolean
  /** Colour of the mark, the pulses and a pointed-at badge. */
  color?: string
  /** Whether the lines from the badges to the centre are drawn. */
  showLines?: boolean
  eyebrow?: string
  heading?: string
  text?: string
  cta?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `OrbitIntegrations`: `speed = 1`, `ringCount = 3`, `pauseOnHover = true`, `color = "var(--primary)"`, `showLines = true`, `eyebrow = "Integrations"`, `heading = "Plugs into the stack you already run"`, `cta = "Browse all integrations"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Orbit speed): a number from 0 to 3 in steps of 0.1. Default 1.
- `ringCount` (Rings): a number from 2 to 3 in steps of 1. Default 3.
- `pauseOnHover` (Stop while pointed at): true or false. Default true.
- `color` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `showLines` (Lines to the centre): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<OrbitIntegrations {...props} className={…} />
```

## Keyboard and screen readers

The heading, text and links are ordinary content, and the integration names are also given in text for screen readers. The orbit is decoration and hidden from them; nothing in it takes focus. With reduced motion the badges sit still and nothing pulses.

## Done when

- The file exports `OrbitIntegrations` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
