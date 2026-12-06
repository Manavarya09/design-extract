"use client"

// designlang UI: data table.
// Written for the library; no third-party code. A real <table> described by
// column definitions, with sortable headers, row selection with a header
// checkbox, a text filter, a status filter, pagination, an empty result
// state and a bar of bulk actions that appears while rows are selected. On a
// narrow screen the table scrolls sideways inside a focusable region and the
// first column stays in view. Sorting follows the WAI-ARIA Authoring
// Practices sortable table pattern: a button in each header, aria-sort on
// the header cell.

import * as React from "react"

import { cn } from "@/lib/utils"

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

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const field =
  "h-9 rounded-button border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground"

export function DataTable<Row>({
  title,
  description,
  columns,
  rows,
  getRowId,
  getRowLabel,
  noun = ["row", "rows"],
  filter,
  searchPlaceholder = "Search",
  bulkActions,
  actions,
  pageSizes = [8, 16, 32],
  defaultPageSize,
  defaultSort,
  defaultSelected,
  defaultQuery = "",
  onSelectionChange,
  locale = "en",
  heading: Heading = "h3",
  className,
  ...props
}: DataTableProps<Row>) {
  const uid = React.useId()
  const [query, setQuery] = React.useState(defaultQuery)
  const [choice, setChoice] = React.useState("")
  const [sort, setSort] = React.useState<DataTableSort | null>(defaultSort ?? null)
  const [pageSize, setPageSize] = React.useState(defaultPageSize ?? pageSizes[0])
  const [page, setPage] = React.useState(0)
  const [selected, setSelectedState] = React.useState<Set<string>>(
    () => new Set(defaultSelected)
  )
  const headerBox = React.useRef<HTMLInputElement>(null)

  const setSelected = (next: Set<string>) => {
    setSelectedState(next)
    onSelectionChange?.([...next])
  }

  const needle = query.trim().toLowerCase()
  const visible = rows.filter((row) => {
    if (filter && choice && filter.value(row) !== choice) return false
    if (!needle) return true
    return columns.some(
      (column) =>
        column.value &&
        column.searchable !== false &&
        String(column.value(row)).toLowerCase().includes(needle)
    )
  })

  const sortColumn = sort ? columns.find((column) => column.id === sort.id) : undefined
  const sorted =
    sort && sortColumn?.value
      ? visible
          .map((row, index) => ({ row, index, key: sortColumn.value!(row) }))
          .sort((a, b) => {
            const order =
              typeof a.key === "number" && typeof b.key === "number"
                ? a.key - b.key
                : String(a.key).localeCompare(String(b.key), locale, { numeric: true, sensitivity: "base" })
            return (sort.direction === "ascending" ? order : -order) || a.index - b.index
          })
          .map((entry) => entry.row)
      : visible

  const total = sorted.length
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(page, pages - 1)
  const pageRows = sorted.slice(current * pageSize, current * pageSize + pageSize)
  const pageIds = pageRows.map(getRowId)
  const onPage = pageIds.filter((id) => selected.has(id)).length
  const allOnPage = pageIds.length > 0 && onPage === pageIds.length
  const someOnPage = onPage > 0 && !allOnPage

  // A checkbox can only be made "partly ticked" from script.
  React.useEffect(() => {
    if (headerBox.current) headerBox.current.indeterminate = someOnPage
  }, [someOnPage])

  const togglePage = () => {
    const next = new Set(selected)
    for (const id of pageIds) {
      if (allOnPage) next.delete(id)
      else next.add(id)
    }
    setSelected(next)
  }
  const toggleRow = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }
  const toggleSort = (id: string) => {
    setSort((before) =>
      before?.id === id && before.direction === "ascending"
        ? { id, direction: "descending" }
        : { id, direction: "ascending" }
    )
    setPage(0)
  }
  // A change of filter goes back to the first page and drops the selection,
  // so a bulk action never touches rows that are no longer in view.
  const narrowed = () => {
    setPage(0)
    if (selected.size) setSelected(new Set())
  }
  const clearFilters = () => {
    setQuery("")
    setChoice("")
    narrowed()
  }

  const chosenRows = rows.filter((row) => selected.has(getRowId(row)))
  const count = (n: number) => `${n} ${n === 1 ? noun[0] : noun[1]}`
  const range =
    total === 0
      ? `No ${noun[1]} to show`
      : `${current * pageSize + 1} to ${current * pageSize + pageRows.length} of ${total}`

  return (
    <section
      data-slot="data-table"
      aria-labelledby={`${uid}-title`}
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <div data-slot="data-table-toolbar" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-4 sm:p-5">
        <div className="min-w-0">
          <Heading id={`${uid}-title`} className="text-lg font-pack-heading tracking-tight">
            {title}
          </Heading>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 md:w-auto">
          <label className="relative block w-full sm:w-auto sm:min-w-40 sm:flex-1 md:w-64 md:flex-none">
            <span className="sr-only">
              Search {noun[1]}
            </span>
            <svg aria-hidden="true" viewBox="0 0 16 16" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <circle cx="7" cy="7" r="4.25" />
              <path d="m10.25 10.25 3 3" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                narrowed()
              }}
              placeholder={searchPlaceholder}
              className={cn(field, "w-full pr-3 pl-9", ring)}
            />
          </label>
          {filter ? (
            <label className="relative block max-sm:flex-1">
              <span className="sr-only">{filter.label}</span>
              <select
                value={choice}
                onChange={(event) => {
                  setChoice(event.target.value)
                  narrowed()
                }}
                className={cn(field, "appearance-none pr-9 pl-3 font-medium max-sm:w-full", ring)}
              >
                <option value="">{filter.allLabel}</option>
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Chevron className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 rotate-90" />
            </label>
          ) : null}
          {actions}
        </div>
      </div>

      {selected.size > 0 ? (
        <div
          role="group"
          aria-label="Actions for the selected rows"
          data-slot="data-table-bulk"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-foreground px-4 py-2.5 text-sm text-background motion-safe:animate-pack-rise sm:px-5"
        >
          <p className="font-medium tabular-nums">
            {selected.size} selected
          </p>
          {allOnPage && selected.size < total ? (
            <button
              type="button"
              onClick={() => setSelected(new Set([...selected, ...sorted.map(getRowId)]))}
              className={cn("rounded-sm font-medium underline underline-offset-4", ring)}
            >
              Select all {count(total)}
            </button>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 max-sm:order-last max-sm:w-full sm:ml-auto sm:justify-end">
            {bulkActions?.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => {
                  action.onSelect(chosenRows)
                  if (!action.keepSelection) setSelected(new Set())
                }}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-button px-2.5 text-[0.8125rem] font-medium whitespace-nowrap sm:px-3 [&_svg]:size-3.5 max-sm:[&_svg]:hidden",
                  action.primary
                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                    : "border border-background/40 text-background hover:border-background",
                  ring
                )}
              >
                {action.icon}
                {action.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            aria-label="Clear the selection"
            className={cn("-mr-1.5 grid size-8 place-items-center rounded-button text-background hover:bg-background/15 max-sm:ml-auto", ring)}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        </div>
      ) : null}

      <div
        role="region"
        aria-labelledby={`${uid}-title`}
        tabIndex={0}
        data-slot="data-table-scroll"
        className={cn("overflow-x-auto border-t border-border focus-visible:-outline-offset-2", ring)}
      >
        <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">
            {title}. {range}.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-11 border-b border-border bg-background p-0">
                <Check
                  ref={headerBox}
                  checked={allOnPage}
                  onChange={togglePage}
                  disabled={pageIds.length === 0}
                  label={`Select all ${noun[1]} on this page`}
                />
              </th>
              {columns.map((column, index) => {
                const direction = sort?.id === column.id ? sort.direction : undefined
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={column.sortable ? (direction ?? "none") : undefined}
                    className={cn(
                      "h-10 border-b border-border bg-background px-3 text-xs font-medium whitespace-nowrap text-muted-foreground",
                      index === 0 && "sticky left-11 z-10 pl-1 max-lg:shadow-[1px_0_0_var(--color-border)]",
                      column.align === "end" && "text-right",
                      column.className
                    )}
                  >
                    {column.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column.id)}
                        className={cn(
                          "-mx-2 inline-flex h-7 items-center gap-1 rounded-sm px-2 hover:text-foreground",
                          direction && "text-foreground",
                          ring
                        )}
                      >
                        {column.header}
                        <svg aria-hidden="true" viewBox="0 0 12 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m3.25 5.25 2.75-2.75 2.75 2.75" className={direction === "descending" ? "opacity-25" : direction ? "" : "opacity-60"} />
                          <path d="m3.25 8.75 2.75 2.75 2.75-2.75" className={direction === "ascending" ? "opacity-25" : direction ? "" : "opacity-60"} />
                        </svg>
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => {
              const id = getRowId(row)
              const isSelected = selected.has(id)
              const cellFill = isSelected ? "bg-background" : "bg-card group-hover/row:bg-background"
              return (
                <tr key={id} data-selected={isSelected || undefined} className="group/row">
                  <td
                    className={cn(
                      "sticky left-0 z-10 w-11 border-b border-border p-0 group-last/row:border-b-0",
                      cellFill,
                      isSelected && "shadow-[inset_2px_0_0_var(--color-primary)]"
                    )}
                  >
                    <Check
                      checked={isSelected}
                      onChange={() => toggleRow(id)}
                      label={`Select ${getRowLabel(row)}`}
                    />
                  </td>
                  {columns.map((column, index) => (
                    <td
                      key={column.id}
                      className={cn(
                        "border-b border-border px-3 py-2.5 align-middle group-last/row:border-b-0",
                        cellFill,
                        index === 0 && "sticky left-11 z-10 pl-1 max-lg:shadow-[1px_0_0_var(--color-border)]",
                        column.align === "end" && "text-right tabular-nums",
                        column.className
                      )}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {total === 0 ? (
        <div data-slot="data-table-empty" className="flex flex-col items-center px-6 py-12 text-center">
          <NoRows />
          <p className="mt-5 text-base font-pack-heading tracking-tight">
            No {noun[1]} match
          </p>
          <p className="mt-1.5 max-w-[40ch] text-sm leading-relaxed text-muted-foreground">
            {needle ? <>Nothing matches “{query.trim()}”</> : <>Nothing matches</>}
            {filter && choice ? (
              <> with {filter.label.toLowerCase()} “{filter.options.find((o) => o.value === choice)?.label}”</>
            ) : null}
            . Try a shorter search or another filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className={cn("mt-5 inline-flex h-9 items-center rounded-button border border-input px-4 text-sm font-medium hover:border-foreground", ring)}
          >
            Clear filters
          </button>
        </div>
      ) : null}

      <div data-slot="data-table-footer" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-4 py-3 text-sm sm:px-5">
        <label className="flex items-center gap-2 text-muted-foreground">
          Rows per page
          <span className="relative">
            <select
              value={pageSize}
              onChange={(event) => {
                setPageSize(Number(event.target.value))
                setPage(0)
              }}
              className={cn(field, "h-8 appearance-none pr-7 pl-2.5 font-medium tabular-nums", ring)}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <Chevron className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 rotate-90 text-foreground" />
          </span>
        </label>
        <div className="flex items-center gap-3">
          <p aria-live="polite" aria-atomic="true" className="tabular-nums">
            {range}
          </p>
          <div className="flex gap-1.5">
            <PageButton label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)}>
              <Chevron className="size-4 rotate-180" />
            </PageButton>
            <PageButton label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
              <Chevron className="size-4" />
            </PageButton>
          </div>
        </div>
      </div>
    </section>
  )
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  )
}

function PageButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string
  disabled: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-button border border-input text-foreground hover:border-foreground disabled:pointer-events-none disabled:opacity-40",
        ring
      )}
    >
      {children}
    </button>
  )
}

// A native checkbox drawn in the theme's colours, in a 44px target.
function Check({
  checked,
  onChange,
  label,
  disabled,
  ref,
}: {
  checked: boolean
  onChange: () => void
  label: string
  disabled?: boolean
  ref?: React.Ref<HTMLInputElement>
}) {
  return (
    <label className="relative grid size-11 cursor-pointer place-items-center">
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        aria-label={label}
        className={cn(
          "peer size-4 cursor-pointer appearance-none rounded-[4px] border border-input bg-background checked:border-foreground checked:bg-foreground indeterminate:border-foreground indeterminate:bg-foreground disabled:cursor-default disabled:opacity-50",
          ring
        )}
      />
      <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute size-3 text-background opacity-0 peer-checked:opacity-100 peer-indeterminate:opacity-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute size-3 text-background opacity-0 peer-indeterminate:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M3 6h6" />
      </svg>
    </label>
  )
}

// Rows with nothing in them and a magnifier.
function NoRows() {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 96" fill="none" className="block h-auto w-36">
      <rect x="18" y="10" width="112" height="76" rx="8" className="fill-background stroke-input" strokeWidth="1.5" />
      <path d="M18 30h112M18 48h112M18 66h112" className="stroke-border" strokeWidth="1.5" />
      <g className="stroke-input" strokeWidth="3" strokeLinecap="round">
        <path d="M30 20h20M64 20h14M92 20h14" />
      </g>
      <g className="stroke-border" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 7">
        <path d="M30 39h28M64 39h20M30 57h22M64 57h26M30 75h30M64 75h16" />
      </g>
      <circle cx="116" cy="58" r="19" className="fill-card stroke-foreground" strokeWidth="2.5" />
      <path d="m130 72 13 13" className="stroke-foreground" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M109 58h14" className="stroke-primary" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
