Build a React website section called `ComparisonTable`: "Comparison table".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/comparison-table.json
```

It writes `components/website-pack/comparison-table.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Your product against two alternatives, row by row. Your column is filled and raised, with a button at its foot.

## How it works

Written for the pack; no third-party code. A real table: your column is raised and filled, the others are plain. On a narrow screen the table scrolls sideways and the feature names stay in view.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `ComparisonTable`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ComparisonCell = boolean | string

export type ComparisonRow = { feature: string; cells: ComparisonCell[] }

export type ComparisonColumn = { name: string; note?: string }

export type ComparisonTableProps = {
  title?: string
  description?: string
  /** The first column is yours and is the one picked out. */
  columns?: ComparisonColumn[]
  rows?: ComparisonRow[]
  /** A button at the foot of your column. */
  cta?: { label: string; href: string }
  className?: string
}
```

Defaults, when a prop is left out:

- `ComparisonTable`: `title = "Harbor beside what clinics use now"`, `description = "The same six jobs, done three ways."`, `columns = defaultColumns`, `rows = defaultRows`, `cta = { label: "Start free", href: "#start" }`

## Keyboard and screen readers

A real table with row and column headers. Ticks and dashes read as Yes and No. On a narrow screen the table scrolls sideways, keeps the feature names in view, and can be focused to scroll by keyboard.

## Done when

- The file exports `ComparisonTable` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
