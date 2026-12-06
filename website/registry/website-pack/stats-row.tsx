// designlang Website pack: stats row.
// Written for the pack; no third-party code. Each figure has a small chart
// drawn in SVG from the numbers you pass, so the picture and the claim agree.

import * as React from "react"

import { cn } from "@/lib/utils"

export type StatsRowItem = {
  value: string
  label: string
  /** line: a trend from `series`. bars: one bar per value in `series`. ratio: `series[0]` out of `series[1]` dots. */
  chart?: "line" | "bars" | "ratio"
  series?: number[]
}

export type StatsRowProps = {
  title?: string
  source?: string
  stats?: StatsRowItem[]
  className?: string
}

const defaultStats: StatsRowItem[] = [
  { value: "62%", label: "fewer no-shows in the first three months", chart: "line", series: [21, 20, 17, 18, 14, 12, 11, 9, 8, 8] },
  { value: "9 hrs", label: "of phone time saved at the front desk each week", chart: "bars", series: [2, 3, 5, 6, 8, 9] },
  { value: "4 in 5", label: "cancelled slots filled from the waiting list", chart: "ratio", series: [4, 5] },
]

export function StatsRow({
  title = "What changes after a clinic switches",
  source = "Median across 310 clinics that joined in 2025, measured against their own previous quarter.",
  stats = defaultStats,
  className,
}: StatsRowProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="grid gap-x-12 gap-y-3 lg:grid-cols-12 lg:items-end">
          <h2 className="text-title font-pack-display tracking-display text-balance lg:col-span-6">
            {title}
          </h2>
          {source ? (
            <p className="text-sm text-muted-foreground text-pretty lg:col-span-5 lg:col-start-8">
              {source}
            </p>
          ) : null}
        </div>

        <dl className="mt-10 grid overflow-hidden rounded-card border border-border bg-card text-card-foreground md:grid-cols-3">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={cn(
                "flex flex-col-reverse justify-end p-6 sm:p-8",
                index > 0 && "border-t border-border md:border-l md:border-t-0"
              )}
            >
              <div aria-hidden="true" className="mt-8">
                <Chart stat={stat} />
              </div>
              <dd className="mt-2 max-w-[26ch] text-sm leading-relaxed text-muted-foreground">
                {stat.label}
              </dd>
              <dt className="text-display font-pack-display tracking-display tabular-nums">
                {stat.value}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Chart({ stat }: { stat: StatsRowItem }) {
  const series = stat.series ?? []
  if (!series.length) return null

  if (stat.chart === "ratio") {
    const [part, whole] = series
    return (
      <div className="flex h-16 items-center gap-2">
        {Array.from({ length: whole }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-10 flex-1 rounded-button",
              index < part ? "bg-primary" : "border border-dashed border-input"
            )}
          />
        ))}
      </div>
    )
  }

  const max = Math.max(...series)
  if (stat.chart === "bars") {
    return (
      <div className="flex h-16 items-end gap-1.5 border-b border-border">
        {series.map((value, index) => (
          <span
            key={index}
            style={{
              height: `${(value / max) * 100}%`,
              animationDelay: `${index * 60}ms`,
            }}
            className={cn(
              "flex-1 origin-bottom rounded-t-[3px] motion-safe:animate-pack-grow",
              index === series.length - 1
                ? "bg-primary"
                : "border border-b-0 border-input bg-background"
            )}
          />
        ))}
      </div>
    )
  }

  // A line across a 100 by 40 box, with the last point marked.
  const step = 100 / (series.length - 1)
  const min = Math.min(...series)
  const points = series.map(
    (value, index) =>
      [index * step, 36 - ((value - min) / (max - min || 1)) * 32] as const
  )
  const path = points
    .map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ")
  const [lastX, lastY] = points[points.length - 1]
  return (
    <div className="relative h-16 border-b border-border">
      <svg
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full overflow-visible"
      >
        <path
          d={path}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-foreground"
        />
      </svg>
      <span
        style={{ left: `${lastX}%`, top: `${(lastY / 40) * 100}%` }}
        className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary"
      />
    </div>
  )
}
