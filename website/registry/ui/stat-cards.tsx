// designlang UI: stat cards.
// Written for the library; no third-party code. Tiles for headline numbers:
// a label, a value in tabular figures, the change against the last period
// said in words with an arrow, and a sparkline drawn in SVG from a series.
// One tile can be picked out in inverted colours; two densities.

import * as React from "react"

import { cn } from "@/lib/utils"

export type StatChange = {
  direction: "up" | "down" | "flat"
  /** How much, without the direction: "12%", "3". Leave out when flat. */
  value?: string
  /** What it is compared with: "on last week". */
  label?: string
}

export type StatCardProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: string
  value: string
  /** A small unit after the value: "days", "%". */
  unit?: string
  change?: StatChange
  /** Numbers for the sparkline, oldest first. */
  series?: number[]
  /** What the sparkline shows, for screen readers. A plain summary is written if left out. */
  seriesLabel?: string
  /** Inverted colours, for the one tile that matters most. */
  emphasis?: boolean
  density?: "comfortable" | "compact"
}

const words = { up: "Up", down: "Down", flat: "No change" }

const arrows = {
  up: "M3.5 8.5 8.5 3.5M4.5 3.5h4v4",
  down: "M3.5 3.5 8.5 8.5M4.5 8.5h4v-4",
  flat: "M2.5 6h7",
}

export function StatCard({
  label,
  value,
  unit,
  change,
  series,
  seriesLabel,
  emphasis = false,
  density = "comfortable",
  className,
  ...props
}: StatCardProps) {
  const id = React.useId()
  const compact = density === "compact"
  const quiet = emphasis ? "" : "text-muted-foreground"

  const changeLine = change ? (
    <p data-slot="stat-change" className={cn("flex items-center gap-1.5", compact ? "text-xs" : "text-sm")}>
      <span
        aria-hidden="true"
        className={cn(
          "grid shrink-0 place-items-center rounded-full border",
          compact ? "size-4" : "size-5",
          emphasis ? "border-background/40" : "border-input"
        )}
      >
        <svg viewBox="0 0 12 12" className={compact ? "size-2.5" : "size-3"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d={arrows[change.direction]} />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="font-medium tabular-nums">
          {words[change.direction]}
          {change.value ? ` ${change.value}` : ""}
        </span>
        {change.label ? <span className={quiet}> {change.label}</span> : null}
      </span>
    </p>
  ) : null

  const spark = series && series.length > 1 ? (
    <Sparkline
      series={series}
      label={seriesLabel}
      emphasis={emphasis}
      className={compact ? "h-9 w-24 shrink-0" : "mt-auto h-12"}
    />
  ) : null

  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="stat-card"
      data-emphasis={emphasis || undefined}
      className={cn(
        "relative flex min-w-0 flex-col rounded-card border",
        compact ? "p-4" : "p-5",
        emphasis
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <div className={cn("flex min-w-0 justify-between gap-4", compact ? "items-end" : "flex-col")}>
        <div className="min-w-0">
          <p id={id} data-slot="stat-label" className={cn("text-sm", quiet, emphasis && "font-medium")}>
            {label}
          </p>
          <p
            data-slot="stat-value"
            className={cn(
              "flex items-baseline gap-1.5 font-pack-display tracking-display tabular-nums",
              compact ? "mt-1.5 text-2xl leading-none" : "mt-3 text-4xl leading-none"
            )}
          >
            {value}
            {unit ? (
              <span className={cn("text-sm font-normal tracking-normal", quiet)}>{unit}</span>
            ) : null}
          </p>
        </div>
        {compact ? spark : null}
      </div>
      {changeLine ? <div className="mt-3">{changeLine}</div> : null}
      {compact || !spark ? null : <div className="flex flex-1 flex-col pt-5">{spark}</div>}
    </div>
  )
}

export type SparklineProps = Omit<React.ComponentProps<"div">, "children"> & {
  series: number[]
  /** What the line shows, for screen readers. */
  label?: string
  /** Set when it sits on the inverted fill. */
  emphasis?: boolean
}

/** A small trend line with a soft fill under it and a dot on the latest value. */
export function Sparkline({ series, label, emphasis = false, className, ...props }: SparklineProps) {
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  // The drawing is 100 wide and 32 tall and is stretched to its box; the
  // line keeps its thickness. 4 units are kept clear above and below.
  const points = series.map((v, i) => [
    (i / (series.length - 1)) * 100,
    28 - ((v - min) / span) * 24,
  ])
  const line = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("")
  const last = points[points.length - 1]
  const first = series[0]
  const latest = series[series.length - 1]
  const summary =
    label ??
    `Trend over ${series.length} periods: ${latest > first ? "rising" : latest < first ? "falling" : "level"}, from ${first} to ${latest}.`

  return (
    <div data-slot="sparkline" className={cn("relative pr-1.5", className)} {...props}>
      <span className="sr-only">{summary}</span>
      <div aria-hidden="true" className="relative size-full">
        <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="block size-full overflow-visible" fill="none">
          <path d={`${line}L100 32L0 32Z`} className="fill-current opacity-10" />
          <path d={line} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className={cn(
            "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-primary",
            emphasis ? "border-foreground" : "border-card"
          )}
          style={{ left: `${last[0]}%`, top: `${(last[1] / 32) * 100}%` }}
        />
      </div>
    </div>
  )
}

export type StatCardsProps = Omit<React.ComponentProps<"div">, "children"> & {
  items?: StatCardProps[]
  density?: "comfortable" | "compact"
  /** One panel with hairlines between the tiles, instead of separate tiles. */
  joined?: boolean
  /** Tiles in a row on a wide screen. */
  columns?: 2 | 3 | 4
  children?: React.ReactNode
}

const cols = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
}

/** A responsive grid of tiles. Pass `items`, or put your own `StatCard`s inside. */
export function StatCards({
  items,
  density = "comfortable",
  joined = false,
  columns = 4,
  className,
  children,
  ...props
}: StatCardsProps) {
  return (
    <div
      data-slot="stat-cards"
      className={cn(
        "grid grid-cols-1",
        cols[columns],
        joined
          ? "gap-px overflow-hidden rounded-card border border-border bg-border"
          : density === "compact"
            ? "gap-3"
            : "gap-4",
        className
      )}
      {...props}
    >
      {items?.map((item) => (
        <StatCard
          key={item.label}
          density={density}
          {...item}
          className={cn(joined && "rounded-none border-0", item.className)}
        />
      ))}
      {children}
    </div>
  )
}
