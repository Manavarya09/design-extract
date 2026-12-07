"use client"

import * as React from "react"

import { Slider } from "../slider"

const trails = [
  { name: "Ridgeback Loop", km: 7.5, climb: 320, drive: 25 },
  { name: "Oxbow and Falls", km: 12, climb: 540, drive: 40 },
  { name: "Saltmarsh Boardwalk", km: 4, climb: 20, drive: 15 },
  { name: "Cairn Pass", km: 18, climb: 1150, drive: 70 },
  { name: "Heron Lake Circuit", km: 9, climb: 140, drive: 35 },
  { name: "Old Quarry Climb", km: 6, climb: 610, drive: 50 },
  { name: "Long Meadow Way", km: 15.5, climb: 380, drive: 55 },
]

const minutes = (v: number) => (v >= 60 ? `${Math.floor(v / 60)} h ${v % 60 ? `${v % 60} min` : ""}`.trim() : `${v} min`)

export default function SliderDemo() {
  const [distance, setDistance] = React.useState([6, 14])
  const [climb, setClimb] = React.useState([600])
  const [drive, setDrive] = React.useState([45])
  const matches = trails.filter(
    (t) => t.km >= distance[0] && t.km <= distance[1] && t.climb <= climb[0] && t.drive <= drive[0]
  )

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-10">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Find a trail</h2>
          <p className="mt-1 text-sm text-muted-foreground">Starting from Kestrel Bay</p>
        </header>

        <div className="grid gap-8 px-5 py-6 sm:px-7">
          <Slider
            label="Distance"
            min={2}
            max={20}
            step={0.5}
            minStepsBetweenThumbs={2}
            value={distance}
            onValueChange={setDistance}
            formatValue={(v) => `${v} km`}
            marks={[{ value: 2, label: "2 km" }, 5, { value: 10, label: "10 km" }, 15, { value: 20, label: "20 km" }]}
          />
          <Slider
            label="Most climbing"
            min={0}
            max={1200}
            step={50}
            value={climb}
            onValueChange={setClimb}
            formatValue={(v) => `${v} m`}
            hint="Total height gained over the walk."
          />
          <Slider
            label="Longest drive"
            min={15}
            max={90}
            step={15}
            value={drive}
            onValueChange={setDrive}
            formatValue={minutes}
            marks={[15, 30, 45, 60, 75, 90].map((v) => (v % 45 === 0 || v === 15 ? { value: v, label: minutes(v) } : v))}
          />
        </div>

        <div className="border-t border-border px-5 py-5 sm:px-7">
          <p className="text-sm font-medium tabular-nums" aria-live="polite">
            {matches.length} {matches.length === 1 ? "trail" : "trails"} match
          </p>
          <ul className="mt-3 divide-y divide-border">
            {matches.map((t) => (
              <li key={t.name} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5 text-sm">
                <span className="font-medium">{t.name}</span>
                <span className="text-muted-foreground tabular-nums">
                  {t.km} km, {t.climb} m up, {minutes(t.drive)} away
                </span>
              </li>
            ))}
            {matches.length === 0 ? (
              <li className="py-2.5 text-sm text-muted-foreground">
                Nothing that short and that close. Try a longer drive.
              </li>
            ) : null}
          </ul>
        </div>
      </section>

      <aside className="grid gap-7 rounded-card border border-border px-5 py-6">
        <Slider
          label="Map detail"
          defaultValue={[2]}
          min={1}
          max={3}
          step={1}
          formatValue={(v) => ["Simple", "Standard", "Every path"][v - 1]}
          marks={[{ value: 1, label: "Simple" }, 2, { value: 3, label: "Every path" }]}
        />
        <Slider
          label="Contour lines"
          defaultValue={[40]}
          formatValue={(v) => `${v}%`}
          hint="How strongly they show on the map."
        />
        <Slider
          label="Offline area"
          defaultValue={[25]}
          disabled
          formatValue={(v) => `${v} km`}
          hint="Download the region first to change this."
        />
        <div className="grid gap-2">
          <p className="text-sm font-medium">Without a label line</p>
          <Slider aria-label="Map zoom" defaultValue={[60]} showValue={false} />
        </div>
      </aside>
    </div>
  )
}
