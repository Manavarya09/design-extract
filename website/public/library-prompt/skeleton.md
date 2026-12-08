Build a React UI component called `Skeleton`: "Skeleton".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/skeleton.json
```

It writes `components/designlang/skeleton.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Placeholder blocks (text line, circle, rectangle) with a gentle pulse, plus ready-made layouts for a card, table rows, a list and a paragraph, and a region wrapper for the part of the page that is loading.

## How it works

line, a circle, a rectangle) with a gentle pulse that stops under reduced motion, a region that tells screen readers it is loading, and three ready-made layouts: a card, table rows and a list.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `Skeleton`, `SkeletonRegion`, `SkeletonText`, `SkeletonList`, `SkeletonTable`, `SkeletonCard`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SkeletonProps = React.ComponentProps<"span"> & {
  shape?: "line" | "circle" | "rect"
}

export type SkeletonRegionProps = React.ComponentProps<"div"> & {
  /** What a screen reader hears in place of the blocks. */
  label?: string
  /** Set to false once the content has arrived to drop the busy state. */
  loading?: boolean
}

export type SkeletonTextProps = React.ComponentProps<"div"> & { lines?: number }

export type SkeletonListProps = React.ComponentProps<"div"> & {
  items?: number
  /** A circle before each row, for lists of people. */
  avatar?: boolean
  /** A short block at the end of each row, where a time or a badge will be. */
  trailing?: boolean
}

export type SkeletonTableProps = React.ComponentProps<"div"> & {
  rows?: number
  columns?: number
}

export type SkeletonCardProps = React.ComponentProps<"div"> & {
  /** Rows in the body of the card. */
  rows?: number
  /** Two button-sized blocks under the rows. */
  footer?: boolean
}
```

Defaults, when a prop is left out:

- `Skeleton`: `shape = "line"`
- `SkeletonRegion`: `label = "Loading"`, `loading = true`
- `SkeletonText`: `lines = 3`
- `SkeletonList`: `items = 4`, `avatar = true`, `trailing = true`
- `SkeletonTable`: `rows = 5`, `columns = 4`
- `SkeletonCard`: `rows = 4`, `footer = true`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Skeleton shape="circle" className="size-11" />
<Skeleton className="h-3.5 w-40" />
<Skeleton shape="rect" className="hidden h-12 w-28 md:block" />
<SkeletonRegion label="Loading the schedule">
<SkeletonRegion label="Loading the schedule" loading={reloading}>
<SkeletonRegion label="Loading visits" className="rounded-card border border-border bg-card">
<SkeletonText lines={3} className="hidden w-56 sm:grid" />
<SkeletonTable rows={4} columns={3} className="sm:hidden" />
<SkeletonCard rows={4} />
```

## Keyboard and screen readers

The blocks are hidden from screen readers. SkeletonRegion marks the loading part with aria-busy and announces one visually hidden "Loading" message through a status role; set loading to false when the content arrives. The pulse does not run when reduced motion is asked for.

## Done when

- The file exports `Skeleton`, `SkeletonRegion`, `SkeletonText`, `SkeletonList`, `SkeletonTable`, `SkeletonCard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
