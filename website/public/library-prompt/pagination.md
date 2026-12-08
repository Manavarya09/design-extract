Build a React UI component called `Pagination`: "Pagination".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/pagination.json
```

It writes `components/designlang/pagination.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Page links with previous and next in two sizes. Gaps are worked out from the page, the page count and how many neighbours to show; on a narrow screen it becomes "Page 3 of 12". PaginationSummary adds the rows shown and a rows-per-page select.

## How it works

Controlled: pass `page` and either `onPageChange` (buttons) or `hrefFor` (links).

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `pageRange`, `Pagination`, `PaginationSummary`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PageRangeItem = number | "gap-before" | "gap-after"

export type PaginationProps = Omit<React.ComponentProps<"nav">, "children"> & {
  /** The current page, counted from 1. */
  page: number
  pageCount: number
  /** Renders buttons and calls this with the page asked for. */
  onPageChange?: (page: number) => void
  /** Renders links instead of buttons, for pages that live at their own address. */
  hrefFor?: (page: number) => string
  /** Pages shown either side of the current one. */
  siblings?: number
  size?: "sm" | "md"
  /** "Page 3 of 12" in place of the page links. `auto` does so under 640px. */
  compact?: boolean | "auto"
  previousLabel?: string
  nextLabel?: string
}

export type PaginationSummaryProps = Omit<React.ComponentProps<"div">, "children"> & {
  page: number
  pageSize: number
  /** How many rows there are in all. */
  total: number
  /** What a row is: "visits", "patients". */
  noun?: string
  /** With `onPageSizeChange`, adds a rows-per-page select. */
  pageSizeOptions?: number[]
  onPageSizeChange?: (pageSize: number) => void
  size?: "sm" | "md"
}
```

Defaults, when a prop is left out:

- `Pagination`: `siblings = 1`, `size = "md"`, `compact = "auto"`, `previousLabel = "Previous"`, `nextLabel = "Next"`
- `PaginationSummary`: `noun = "rows"`, `size = "md"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Pagination page={current} pageCount={pageCount} onPageChange={setPage} />
<Pagination aria-label="Patients, pages" size="sm" siblings={2} page={small} pageCount={24} onPageChange={setSmall} />
<Pagination aria-label="Waiting list, pages" size="sm" compact page={queue} pageCount={3} onPageChange={setQueue} />
<PaginationSummary page={current} pageSize={pageSize} total={TOTAL} noun="visits" pageSizeOptions={…} onPageSizeChange={…} />
<PaginationSummary page={small} pageSize={20} total={472} noun="patients" size="sm" />
```

## Keyboard and screen readers

A nav landmark named Pagination. Every page is a button or link named "Page 4", the current one is marked as the current page, and previous and next are switched off at the ends. The gaps are hidden from screen readers, the rows-per-page select has a label, and the row summary is announced when it changes.

## Done when

- The file exports `pageRange`, `Pagination`, `PaginationSummary` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
