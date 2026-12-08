Build a React animated effect called `DeveloperHero`: "Developer hero".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/developer-hero.json
```

It writes `components/effects/developer-hero.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A developer-tool hero: headline and lede beside a code window with language tabs, a copyable install command and a snippet that types itself, then an event card slides in.

## How it works

A hero for a developer tool: the headline and lede on one side, and on the other a code window with a tab for each language, the install command with a copy button, and a short snippet that types itself in theme colours with a caret. When it finishes, a small "event received" card slides in below the window. Changing tab types the new snippet. Screen readers get the whole snippet at once. With reduced motion the snippet and the card are simply there.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `DeveloperHero`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DeveloperHeroProps = {
  /** Characters typed a second. */
  speed?: number
  /** The language tab open at the start. */
  tab?: Lang
  /** Show the "event received" card once the snippet is typed. */
  toast?: boolean
  /** Frosted glass over a soft light, or a plain solid panel. */
  windowStyle?: "glass" | "solid"
  /** The colour of the caret, keywords, the active tab and the live dot. Any CSS colour. */
  accent?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `DeveloperHero`: `speed = 45`, `tab = "node"`, `toast = true`, `windowStyle = "glass"`, `accent = "var(--primary)"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Typing speed, characters a second): a number from 10 to 120 in steps of 5. Default 45.
- `tab` (Tab at the start): one of "node", "python", "go". Default "node".
- `toast` (Show the event card): true or false. Default true.
- `windowStyle` (Window): one of "glass", "solid". Default "glass".
- `accent` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DeveloperHero {...props} className="py-8 sm:py-8" />
<DeveloperHero {...props} />
```

## Keyboard and screen readers

A real heading and links; the tabs are a tab list with arrow keys, and the copy button says when it has copied. Screen readers get the whole snippet as text while the typing is hidden from them. With reduced motion the snippet and the card are simply there.

## Done when

- The file exports `DeveloperHero` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
