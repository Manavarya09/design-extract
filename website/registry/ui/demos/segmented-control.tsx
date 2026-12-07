"use client"

import * as React from "react"

import { SegmentedControl } from "../segmented-control"

const ranges = {
  "24h": { label: "Last 24 hours", visits: "3,912", change: "+4% on the day before", bars: [22, 30, 18, 12, 9, 14, 35, 52, 61, 58, 66, 48] },
  "7d": { label: "Last 7 days", visits: "27,480", change: "+11% on the week before", bars: [40, 52, 47, 60, 71, 38, 30] },
  "30d": { label: "Last 30 days", visits: "104,215", change: "-2% on the month before", bars: [55, 60, 48, 62, 70, 66, 58, 74, 80, 69] },
  "90d": { label: "Last 90 days", visits: "311,900", change: "+19% on the quarter before", bars: [38, 44, 52, 49, 61, 68, 72, 70, 81] },
} as const

type Range = keyof typeof ranges

function Glyph({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const views = [
  { value: "list", label: "List", "aria-label": "List", icon: <Glyph d="M2.5 4h11M2.5 8h11M2.5 12h11" /> },
  { value: "grid", label: "Grid", "aria-label": "Grid", icon: <Glyph d="M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z" /> },
  { value: "board", label: "Board", "aria-label": "Board", icon: <Glyph d="M2.5 2.5h3v11h-3zM6.5 2.5h3v7h-3zM10.5 2.5h3v9h-3z" /> },
]

export default function SegmentedControlDemo() {
  const [range, setRange] = React.useState<Range>("7d")
  const [view, setView] = React.useState("grid")
  const data = ranges[range]
  const peak = Math.max(...data.bars)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-10">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-7">
          <div>
            <h2 id="demo-traffic" className="text-lg font-pack-heading">Visitors</h2>
            <p className="mt-1 text-sm text-muted-foreground">tidewater.coffee</p>
          </div>
          <SegmentedControl
            aria-label="Time range"
            value={range}
            onValueChange={(v) => setRange(v as Range)}
            options={[
              { value: "24h", label: "24h" },
              { value: "7d", label: "7d" },
              { value: "30d", label: "30d" },
              { value: "90d", label: "90d" },
            ]}
          />
        </header>

        <div className="px-5 py-6 sm:px-7">
          <p className="text-sm text-muted-foreground">{data.label}</p>
          <p className="mt-1 text-3xl font-pack-heading tabular-nums">{data.visits}</p>
          <p className="mt-1 text-sm text-muted-foreground tabular-nums">{data.change}</p>
          <div
            role="img"
            aria-label={`Bar chart of visitors over the ${data.label.toLowerCase()}.`}
            className="mt-6 flex h-32 items-end gap-1.5"
          >
            {data.bars.map((h, i) => (
              <span
                key={`${range}-${i}`}
                className="flex-1 rounded-t-[3px] bg-primary transition-[height] duration-300 motion-reduce:transition-none"
                style={{ height: `${h}%`, opacity: h === peak ? 1 : 0.55 }}
              />
            ))}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-7">
          <p className="text-sm font-medium">Top pages</p>
          <SegmentedControl
            size="sm"
            iconOnly
            aria-label="Layout"
            value={view}
            onValueChange={setView}
            options={views}
          />
        </footer>
      </section>

      <aside className="grid gap-6 rounded-card border border-border px-5 py-6">
        <div className="grid gap-2">
          <p id="demo-units" className="text-sm font-medium">Units</p>
          <SegmentedControl
            aria-labelledby="demo-units"
            fullWidth
            defaultValue="metric"
            options={[
              { value: "metric", label: "Metric" },
              { value: "imperial", label: "Imperial" },
            ]}
          />
        </div>
        <div className="grid gap-2">
          <p id="demo-roast" className="text-sm font-medium">Roast</p>
          <SegmentedControl
            aria-labelledby="demo-roast"
            size="sm"
            fullWidth
            defaultValue="medium"
            options={[
              { value: "light", label: "Light" },
              { value: "medium", label: "Medium" },
              { value: "dark", label: "Dark" },
              { value: "decaf", label: "Decaf", disabled: true },
            ]}
          />
          <p className="text-sm text-muted-foreground">Decaf is back in stock on Friday.</p>
        </div>
        <div className="grid gap-2">
          <p id="demo-locked" className="text-sm font-medium">Grind, set by the cafe</p>
          <SegmentedControl
            aria-labelledby="demo-locked"
            size="sm"
            disabled
            defaultValue="espresso"
            options={[
              { value: "whole", label: "Whole bean" },
              { value: "espresso", label: "Espresso" },
              { value: "filter", label: "Filter" },
            ]}
          />
        </div>
      </aside>
    </div>
  )
}
