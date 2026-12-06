import * as React from "react"

import { ContourMap, type ContourMapProps } from "../contour-map"

const clinics = [
  { name: "Quayside Physiotherapy", place: "Harbour Road", away: "0.4 miles", next: "Today, 4:20 pm" },
  { name: "Northgate Dental", place: "Mill Lane", away: "1.1 miles", next: "Tomorrow, 9:00 am" },
  { name: "Fenwick Eye Clinic", place: "Station Square", away: "2.3 miles", next: "Thursday, 2:40 pm" },
]

export default function Demo(props: ContourMapProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) return <ContourMap {...rest} className="size-full" />
  return (
    <ContourMap {...rest} className="grid place-items-center px-6 py-16">
      <div className="grid w-full max-w-5xl items-center gap-10 md:grid-cols-[1fr_22rem]">
        <div>
          <h2 className="text-display font-pack-display tracking-display text-balance">
            Find a clinic near you
          </h2>
          <p className="mt-4 max-w-[42ch] text-body text-muted-foreground">
            Harbor lists the nearest clinics with their next free appointment. Move the pointer to
            raise a hill on the map.
          </p>
          <a
            href="#clinics"
            className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Use my location
          </a>
        </div>
        <ul className="divide-y divide-border rounded-card border border-border bg-card text-sm">
          {clinics.map((clinic) => (
            <li key={clinic.name} className="flex items-start justify-between gap-4 px-4 py-3.5">
              <div className="min-w-0">
                <p className="font-medium">{clinic.name}</p>
                <p className="mt-0.5 text-muted-foreground">
                  {clinic.place}, {clinic.away}
                </p>
              </div>
              <p className="shrink-0 text-right text-muted-foreground">{clinic.next}</p>
            </li>
          ))}
        </ul>
      </div>
    </ContourMap>
  )
}
