"use client"

// designlang UI: chart card.
// Written for the library; no third-party code. A card with a title, a
// period switch, a legend and a chart drawn in SVG and markup from data
// props: bars (single or grouped), a line, or an area, with gridlines, axis
// labels and a readout of the nearest point on hover or focus. The same
// numbers are also given as a visually hidden table. The points are one tab
// stop with arrow keys moving between them (roving tabindex, as the WAI-ARIA
// Authoring Practices describe for composite widgets).

import * as React from "react"

import { cn } from "@/lib/utils"

export type ChartSeries = {
  name: string
  /** One number per category. */
  data: number[]
}

export type ChartPeriod = {
  id: string
  /** The text on the period switch: "This week". */
  label: string
  /** Labels along the bottom: "Mon", "Tue". */
  categories: string[]
  series: ChartSeries[]
  /** A headline figure for the period, shown above the chart. */
  summary?: { value: string; label: string }
}

export type ChartCardProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: string
  description?: string
  type?: "bar" | "line" | "area"
  /** One entry per period. With a single period the switch is left out. */
  periods: ChartPeriod[]
  defaultPeriod?: string
  /** Added after each value: "%", " visits". */
  unit?: string
  /** A category whose readout shows until another is pointed at: today, say. */
  highlightIndex?: number
  /** Gridlines above the baseline. */
  ticks?: number
  heading?: "h2" | "h3" | "h4"
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// Series are told apart by fill and by line pattern, not by hue alone: the
// fitted themes carry one accent, so the rest is ink, outline and dashes.
const barFill = ["bg-primary", "bg-foreground", "border border-foreground bg-card"]
const lineStroke = ["stroke-primary", "stroke-foreground", "stroke-muted-foreground"]
const lineDash = [undefined, "5 4", "1.5 4"]
const areaFill = ["fill-primary/15", "fill-foreground/10", "fill-muted-foreground/10"]
const pointEdge = ["border-primary", "border-foreground", "border-muted-foreground"]

// A round step (1, 2, 2.5, 5 or 10 times a power of ten) that fits the data
// into the given number of gridlines.
function scale(max: number, ticks: number) {
  if (max <= 0) return { step: 1, top: ticks }
  const raw = max / ticks
  const power = 10 ** Math.floor(Math.log10(raw))
  const n = raw / power
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * power
  return { step, top: step * ticks }
}

const tidy = (n: number) => String(Math.round(n * 100) / 100)

export function ChartCard({
  title,
  description,
  type = "bar",
  periods,
  defaultPeriod,
  unit = "",
  highlightIndex,
  ticks = 4,
  heading: Heading = "h3",
  className,
  ...props
}: ChartCardProps) {
  const uid = React.useId()
  const [periodId, setPeriodId] = React.useState(defaultPeriod ?? periods[0]?.id)
  const period = periods.find((p) => p.id === periodId) ?? periods[0]
  const { categories, series } = period
  const count = categories.length
  const pinned =
    highlightIndex !== undefined && highlightIndex < count ? highlightIndex : null
  const [hovered, setHovered] = React.useState<number | null>(null)
  const [cursor, setCursor] = React.useState(pinned ?? 0)
  const points = React.useRef<(HTMLButtonElement | null)[]>([])

  const active = hovered !== null && hovered < count ? hovered : pinned
  const tab = Math.min(cursor, count - 1)
  const { step, top } = scale(Math.max(0, ...series.flatMap((s) => s.data)), ticks)
  const format = (n: number) => `${tidy(n)}${unit}`
  const x = (i: number) => ((i + 0.5) / count) * 100
  const y = (v: number) => (1 - v / top) * 100
  const isBar = type === "bar"

  const onKey = (event: React.KeyboardEvent) => {
    const next =
      event.key === "ArrowRight" ? Math.min(tab + 1, count - 1)
      : event.key === "ArrowLeft" ? Math.max(tab - 1, 0)
      : event.key === "Home" ? 0
      : event.key === "End" ? count - 1
      : -1
    if (next < 0) return
    event.preventDefault()
    setCursor(next)
    points.current[next]?.focus()
  }

  const swatch = (index: number) =>
    isBar ? (
      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[2px]", barFill[index % 3])} />
    ) : (
      <svg aria-hidden="true" viewBox="0 0 16 6" className="h-1.5 w-4 shrink-0" fill="none">
        <path d="M1 3h14" className={lineStroke[index % 3]} strokeWidth="2" strokeLinecap="round" strokeDasharray={lineDash[index % 3]} />
      </svg>
    )

  return (
    <section
      data-slot="chart-card"
      aria-labelledby={`${uid}-title`}
      className={cn(
        "flex min-w-0 flex-col rounded-card border border-border bg-card p-5 text-card-foreground",
        className
      )}
      {...props}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <Heading id={`${uid}-title`} className="text-base font-pack-heading tracking-tight">
            {title}
          </Heading>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {periods.length > 1 ? (
          <div
            role="group"
            aria-label="Period"
            data-slot="chart-periods"
            className="inline-flex rounded-button border border-input p-0.5"
          >
            {periods.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === period.id}
                onClick={() => {
                  setPeriodId(p.id)
                  setHovered(null)
                }}
                className={cn(
                  "h-7 rounded-[max(calc(var(--radius-button)-2px),2px)] px-2.5 text-[0.8125rem] font-medium",
                  p.id === period.id
                    ? "bg-foreground text-background"
                    : "text-foreground hover:bg-background",
                  focus
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        {period.summary ? (
          <p className="flex items-baseline gap-2">
            <span className="text-3xl leading-none font-pack-display tracking-display tabular-nums">
              {period.summary.value}
            </span>
            <span className="text-sm text-muted-foreground">{period.summary.label}</span>
          </p>
        ) : (
          <span />
        )}
        <ul data-slot="chart-legend" className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
          {series.map((s, index) => (
            <li key={s.name} className="flex items-center gap-1.5">
              {swatch(index)}
              {s.name}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2">
        {/* Value axis. The hidden label gives the column its width. */}
        <div aria-hidden="true" className="relative text-right text-xs tabular-nums text-muted-foreground">
          <span className="invisible block">{format(top)}</span>
          {Array.from({ length: ticks + 1 }, (_, t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2 leading-none"
              style={{ top: `${(1 - t / ticks) * 100}%` }}
            >
              {format(step * t)}
            </span>
          ))}
        </div>

        <div
          data-slot="chart-plot"
          className="relative h-52 sm:h-56"
          onMouseLeave={() => setHovered(null)}
        >
          <div aria-hidden="true" className="absolute inset-0">
            {Array.from({ length: ticks + 1 }, (_, t) => (
              <span
                key={t}
                className={cn(
                  "absolute inset-x-0 border-t",
                  t === 0 ? "border-input" : "border-dashed border-border"
                )}
                style={{ top: `${(1 - t / ticks) * 100}%` }}
              />
            ))}

            {active !== null ? (
              isBar ? (
                <span
                  className="absolute inset-y-0 rounded-[3px] bg-foreground/[0.06]"
                  style={{ left: `${(active / count) * 100}%`, width: `${100 / count}%` }}
                />
              ) : (
                <span
                  className="absolute inset-y-0 border-l border-input"
                  style={{ left: `${x(active)}%` }}
                />
              )
            ) : null}

            {isBar ? (
              <div key={period.id} className="absolute inset-0 flex">
                {categories.map((category, i) => (
                  <div key={category} className="flex h-full min-w-0 flex-1 justify-center">
                    <div className="flex h-full w-[68%] items-end justify-center gap-[3px]">
                      {series.map((s, index) => (
                        <span
                          key={s.name}
                          className={cn(
                            "max-w-8 min-w-0 flex-1 origin-bottom rounded-t-[3px] motion-safe:animate-pack-grow",
                            barFill[index % 3],
                            index % 3 === 2 && "border-b-0"
                          )}
                          style={{
                            height: `${Math.max((s.data[i] / top) * 100, s.data[i] > 0 ? 1 : 0)}%`,
                            animationDelay: `${i * 30}ms`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none">
                  {series.map((s, index) => {
                    const line = s.data
                      .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
                      .join("")
                    return (
                      <g key={s.name}>
                        {type === "area" ? (
                          <path
                            d={`${line}L${x(count - 1).toFixed(2)} 100L${x(0).toFixed(2)} 100Z`}
                            className={areaFill[index % 3]}
                          />
                        ) : null}
                        <path
                          d={line}
                          className={lineStroke[index % 3]}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray={lineDash[index % 3]}
                          vectorEffect="non-scaling-stroke"
                        />
                      </g>
                    )
                  })}
                </svg>
                {count <= 16
                  ? series.map((s, index) =>
                      s.data.map((v, i) => (
                        <span
                          key={`${s.name}-${i}`}
                          className={cn(
                            "absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-card",
                            pointEdge[index % 3],
                            i === active ? "size-3" : "size-2"
                          )}
                          style={{ left: `${x(i)}%`, top: `${y(v)}%` }}
                        />
                      ))
                    )
                  : null}
              </>
            )}
          </div>

          {/* One target per category. Only one is a tab stop; arrows move between them. */}
          <div
            role="group"
            aria-label={`${title}, ${period.label}. Use the left and right arrow keys to read each value.`}
            className="absolute inset-0 flex"
            onKeyDown={onKey}
          >
            {categories.map((category, i) => (
              <button
                key={category}
                ref={(node) => {
                  points.current[i] = node
                }}
                type="button"
                tabIndex={i === tab ? 0 : -1}
                aria-label={`${category}: ${series.map((s) => `${s.name} ${format(s.data[i])}`).join(", ")}`}
                onMouseEnter={() => setHovered(i)}
                onFocus={() => {
                  setHovered(i)
                  setCursor(i)
                }}
                onBlur={() => setHovered(null)}
                className="h-full min-w-0 flex-1 cursor-default rounded-[3px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              />
            ))}
          </div>

          {active !== null ? (
            <div
              aria-hidden="true"
              data-slot="chart-readout"
              className="pointer-events-none absolute top-1 z-10 w-max rounded-[min(var(--radius-card),0.5rem)] border border-border bg-popover px-2.5 py-2 text-xs text-popover-foreground shadow-xl"
              // Beside the point, on whichever side has more room, and no
              // wider than that room plus a little of the card's padding.
              style={
                active <= (count - 1) / 2
                  ? {
                      left: `calc(${((active + 1) / count) * 100}% + 4px)`,
                      maxWidth: `calc(${((count - 1 - active) / count) * 100}% + 0.5rem)`,
                    }
                  : {
                      right: `calc(${((count - active) / count) * 100}% + 4px)`,
                      maxWidth: `calc(${(active / count) * 100}% + 0.5rem)`,
                    }
              }
            >
              <p className="font-medium">{categories[active]}</p>
              <ul className="mt-1 grid gap-1">
                {series.map((s, index) => (
                  <li key={s.name} className="flex items-center gap-1.5">
                    {swatch(index)}
                    <span className="min-w-0 truncate text-muted-foreground">{s.name}</span>
                    <span className="ml-auto pl-2 font-medium tabular-nums">{format(s.data[active])}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <span />
        <div aria-hidden="true" className="flex h-4 text-xs tabular-nums text-muted-foreground">
          {categories.map((category, i) => (
            <span
              key={category}
              className={cn(
                "relative min-w-0 flex-1",
                count > 10 ? i % 2 === 1 && "invisible" : count > 7 && i % 2 === 1 && "max-sm:invisible"
              )}
            >
              <span
                className={cn(
                  "absolute left-1/2 -translate-x-1/2 whitespace-nowrap",
                  i === active && "font-medium text-foreground"
                )}
              >
                {category}
              </span>
            </span>
          ))}
        </div>
      </div>

      <table className="sr-only">
        <caption>
          {title}, {period.label}
        </caption>
        <thead>
          <tr>
            <td />
            {series.map((s) => (
              <th key={s.name} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((category, i) => (
            <tr key={category}>
              <th scope="row">{category}</th>
              {series.map((s) => (
                <td key={s.name}>{format(s.data[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
