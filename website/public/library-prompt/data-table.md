Build a React UI component called `DataTable`: "Data table".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/data-table.json
```

It writes `components/designlang/data-table.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A real table built from column definitions, generic over the row type: sortable headers, row selection with a header checkbox, a text filter, a status filter, pagination with rows per page, an empty result state, and a bar of bulk actions that appears while rows are selected. On narrow screens it scrolls sideways with the first column kept in view.

## How it works

On a narrow screen the table scrolls sideways inside a focusable region and the first column stays in view. Sorting follows the WAI-ARIA Authoring Practices sortable table pattern: a button in each header, aria-sort on the header cell.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `DataTable`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DataTableColumn<Row> = {
  id: string
  header: string
  cell: (row: Row) => React.ReactNode
  /** The plain value behind the cell. Sorting and the text filter use it. */
  value?: (row: Row) => string | number
  sortable?: boolean
  /** Leave this column out of the text filter. */
  searchable?: boolean
  align?: "start" | "end"
  /** Extra classes for the column's cells: a width, say. */
  className?: string
}

export type DataTableSort = { id: string; direction: "ascending" | "descending" }

export type DataTableFilter<Row> = {
  /** The name of the filter, read out for the menu: "Status". */
  label: string
  /** The choice that shows everything: "All statuses". */
  allLabel: string
  options: { value: string; label: string }[]
  value: (row: Row) => string
}

export type DataTableBulkAction<Row> = {
  id: string
  label: string
  icon?: React.ReactNode
  /** The main action gets the accent fill. */
  primary?: boolean
  onSelect: (rows: Row[]) => void
  /** Keep the rows selected afterwards. They are cleared otherwise. */
  keepSelection?: boolean
}

export type DataTableProps<Row> = Omit<React.ComponentProps<"section">, "title"> & {
  title: string
  description?: React.ReactNode
  columns: DataTableColumn<Row>[]
  rows: Row[]
  getRowId: (row: Row) => string
  /** Names a row for its checkbox: "Select Amara Nwosu". */
  getRowLabel: (row: Row) => string
  /** What a row is called, singular and plural: ["visit", "visits"]. */
  noun?: [string, string]
  filter?: DataTableFilter<Row>
  searchPlaceholder?: string
  bulkActions?: DataTableBulkAction<Row>[]
  /** Buttons at the end of the toolbar: "New visit", "Export". */
  actions?: React.ReactNode
  pageSizes?: number[]
  defaultPageSize?: number
  defaultSort?: DataTableSort
  defaultSelected?: string[]
  defaultQuery?: string
  onSelectionChange?: (ids: string[]) => void
  /** The language used to compare text when sorting. */
  locale?: string
  heading?: "h2" | "h3" | "h4"
}
```

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DataTable title="Visits" description="Northgate Dental, 11 to 15 May" noun={…} columns={columns} rows={rows} getRowId={…} getRowLabel={…} searchPlaceholder="Patient, clinician or room" filter={{ label: "Status", allL…>
```

## Keyboard and screen readers

It is a native table with a caption and column headers. Sortable headers are buttons and the header cell carries aria-sort. Every checkbox is a native one named after its row; the header checkbox selects the page and shows a partly ticked state. The filters are a labelled search field and a native select, and the range ("1 to 8 of 42") is announced when it changes. The scrolling area is a named region that takes keyboard focus so it can be scrolled with the arrow keys. Statuses in the demo differ by mark and fill, not colour alone.

## Done when

- The file exports `DataTable` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
