Build a React website section called `FeatureGrid`: "Feature grid".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/feature-grid.json
```

It writes `components/website-pack/feature-grid.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A bento of five cells in different widths, each with a small drawing of the feature: a text thread, a queue, lanes, a form, a chart.

## How it works

Written for the pack; no third-party code. A bento: five cells of different widths, each with a small drawing of the feature made from markup, so every colour comes from the theme.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `FeatureGrid`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FeatureGridItem = {
  title: string
  description: string
  /** One of the drawn pictures, or your own node. */
  visual?: "thread" | "waitlist" | "lanes" | "checklist" | "bars" | React.ReactNode
  /** Columns out of 12 the cell takes from the `lg` breakpoint up. */
  span?: 4 | 5 | 6 | 7 | 8 | 12
}

export type FeatureGridProps = {
  title?: string
  description?: string
  features?: FeatureGridItem[]
  className?: string
}
```

Defaults, when a prop is left out:

- `FeatureGrid`: `title = "Everything between “I need an appointment” and the visit"`, `features = defaultFeatures`

## Keyboard and screen readers

Headings in order: one h2, then an h3 for each feature. The drawings are decoration and are hidden from screen readers.

## Done when

- The file exports `FeatureGrid` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
