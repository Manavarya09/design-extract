import * as React from "react"

import { ParticleWeb, type ParticleWebProps } from "../particle-web"

const figures = [
  { value: "412", label: "Clinics on Harbor" },
  { value: "1.9m", label: "Visits booked last year" },
  { value: "38%", label: "Fewer missed appointments" },
]

export default function Demo({ thumb, ...props }: ParticleWebProps & { thumb?: boolean }) {
  if (thumb) return <ParticleWeb {...props} />
  return (
    <ParticleWeb {...props} className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-4xl">
        <div className="max-w-xl">
          <h2 className="text-title font-pack-heading text-balance">
            Every site, every diary, one network
          </h2>
          <p className="mt-3 max-w-[46ch] text-body text-muted-foreground">
            A slot freed at one site is offered to the waiting list at the others. Move the pointer through the points.
          </p>
        </div>
        <dl className="mt-8 grid gap-3 sm:grid-cols-3">
          {figures.map((figure) => (
            <div key={figure.label} className="rounded-card border border-border bg-card/85 p-5 text-card-foreground">
              <dt className="text-sm text-muted-foreground">{figure.label}</dt>
              <dd className="mt-1 text-title font-pack-display tracking-display">{figure.value}</dd>
            </div>
          ))}
        </dl>
        <a
          href="#network"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Link your sites
        </a>
      </div>
    </ParticleWeb>
  )
}
