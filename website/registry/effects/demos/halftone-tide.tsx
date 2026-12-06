import * as React from "react"

import { HalftoneTide, type HalftoneTideProps } from "../halftone-tide"

const stats = [
  { value: "41%", label: "fewer missed appointments" },
  { value: "3 min", label: "to fill a cancelled slot" },
  { value: "9 in 10", label: "bookings made online" },
]

export default function Demo(props: HalftoneTideProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return <HalftoneTide {...rest} pitch={(rest.pitch ?? 14) * 1.3} waveScale={(rest.waveScale ?? 1) * 0.8} calm={0} className="size-full" />
  }
  return (
    <HalftoneTide {...rest} calm={0} className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-3xl rounded-card border border-border bg-card p-6 sm:p-10">
        <p className="text-sm font-medium text-muted-foreground">Harbor clinics, last quarter</p>
        <h2 className="mt-2 max-w-[22ch] text-title font-pack-heading text-balance">
          The diary stays full without anyone chasing it
        </h2>
        <dl className="mt-8 grid gap-6 border-t border-border pt-8 sm:grid-cols-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse gap-1">
              <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="text-title font-pack-display tracking-display">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 text-sm text-muted-foreground">Move the pointer over the dots to raise a swell.</p>
      </div>
    </HalftoneTide>
  )
}
