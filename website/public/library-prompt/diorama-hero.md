Build a React animated effect called `DioramaHero`: "Diorama hero".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/diorama-hero.json
```

It writes `components/effects/diorama-hero.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A hero built like a paper theatre out of real pictures: a dusk sky, drifting clouds, a town, hills and a phone standing in meadow grass, each layer sliding at its own depth as you scroll or point.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. Every layer sits at its own depth, so they slide past each other as the page scrolls and as the pointer moves. The five pictures are WebP files with transparent backgrounds. By default they load from designlang.app, so it works the moment it is installed; for your own site, copy them from designlang.app/library-art/diorama/ into your public folder and point the art prop at them, or pass your own pictures.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `DioramaHero`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DioramaArt = {
  /** Clouds on a transparent background, one long row. */
  clouds: string
  /** The town, a wide strip with a flat base. */
  town: string
  /** The hills, a wide strip that fills to its bottom edge. */
  hills: string
  /** The grass at the front, a wide strip that fills to its bottom edge. */
  grass: string
  /** The phone, cut out, seen straight on. */
  phone: string
}

export type DioramaHeroProps = {
  /** The words and buttons, set over the sky at the top. */
  children?: React.ReactNode
  /** What stands in the grass at the front. Left out, the phone; null for nothing. */
  subject?: React.ReactNode
  /** Width of whatever stands in the grass, in pixels. */
  subjectWidth?: number
  /** How far the layers slide past each other as the page scrolls. 0 turns it off. */
  depth?: number
  /** How far the layers follow the pointer. 0 turns it off. */
  follow?: number
  /** A slow side-to-side drift of the whole scene, and the lean of the grass, when left alone. 0 holds it still. */
  sway?: number
  /** How fast the clouds cross. 0 parks them. */
  wind?: number
  /** Show the clouds. */
  clouds?: boolean
  /** Show the town on the horizon. */
  town?: boolean
  /** Your own pictures, in place of any of the five. */
  art?: Partial<DioramaArt>
  /** Smallest height of the hero in pixels. */
  minHeight?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `DioramaHero`: `subjectWidth = 190`, `depth = 1`, `follow = 1`, `sway = 1`, `wind = 1`, `clouds = true`, `town = true`, `minHeight = 640`

## Settings

Each of these is a prop, with this range and default:

- `depth` (Slide on scroll): a number from 0 to 2.5 in steps of 0.1. Default 1.
- `follow` (Follows the pointer): a number from 0 to 3 in steps of 0.1. Default 1.
- `sway` (Idle drift): a number from 0 to 3 in steps of 0.1. Default 1.
- `wind` (Cloud speed): a number from 0 to 6 in steps of 0.2. Default 1.
- `clouds` (Clouds): true or false. Default true.
- `town` (Town on the horizon): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DioramaHero {...props} minHeight={630} subjectWidth={210} />
<DioramaHero {...props}>
```

## Keyboard and screen readers

The scene is decoration and is hidden from screen readers; the words and buttons you put in it stay ordinary content and nothing in the scene takes focus. With reduced motion the scene is a still picture: no drift, no sliding with scroll or pointer.

## Done when

- The file exports `DioramaHero` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
