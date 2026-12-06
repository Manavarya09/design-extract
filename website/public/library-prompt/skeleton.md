Build a React UI component called `Skeleton`: "Skeleton".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Placeholder blocks (text line, circle, rectangle) with a gentle pulse, plus ready-made layouts for a card, table rows, a list and a paragraph, and a region wrapper for the part of the page that is loading.

## How it works

line, a circle, a rectangle) with a gentle pulse that stops under reduced motion, a region that tells screen readers it is loading, and three ready-made layouts: a card, table rows and a list.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SkeletonProps = React.ComponentProps<"span"> & {
  shape?: keyof typeof shapes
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

## Keyboard and screen readers

The blocks are hidden from screen readers. SkeletonRegion marks the loading part with aria-busy and announces one visually hidden "Loading" message through a status role; set loading to false when the content arrives. The pulse does not run when reduced motion is asked for.

## Done when

- The file exports `Skeleton` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
