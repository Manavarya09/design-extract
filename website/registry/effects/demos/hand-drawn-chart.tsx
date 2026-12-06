import * as React from "react"

import { HandDrawnChart, type HandDrawnChartProps } from "../hand-drawn-chart"

export default function Demo({ thumb, ...props }: HandDrawnChartProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid place-items-center px-10 py-10">
        <HandDrawnChart {...props} className="w-full max-w-[46rem]" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-2xl rounded-card border border-border bg-card p-5 text-left shadow-[0_30px_80px_-40px_color-mix(in_oklab,var(--primary)_70%,transparent)] sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Harbor, all clinics</p>
            <h2 className="mt-1 text-title font-pack-heading text-balance">Bookings made online, last 26 weeks</h2>
          </div>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-ring shadow-[0_0_10px_1px_var(--ring)]" />
            This week
          </p>
        </div>
        <HandDrawnChart {...props} className="mt-6" label="Online bookings a week over 26 weeks, rising with one dip" />
        <p className="mt-4 text-sm text-muted-foreground">
          The dip is the fortnight the reminder texts were switched off.
        </p>
      </div>
    </div>
  )
}
