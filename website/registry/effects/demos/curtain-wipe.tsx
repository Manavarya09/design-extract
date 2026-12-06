import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { CurtainWipe, type CurtainView, type CurtainWipeProps } from "../curtain-wipe"

const projects = [
  { title: "Saltmarsh Library", shot: "open-book", place: "Norfolk, 2025", body: "A reading room on stilts over the reed beds, with a signage system cut from the same larch as the walls.", facts: ["Identity", "Wayfinding", "14 months"] },
  { title: "Orbit Coffee", shot: "coffee-beans", place: "Leeds, 2024", body: "Nine cafes, one roastery and a bag that tells you which week the beans were roasted.", facts: ["Packaging", "Interiors", "9 sites"] },
  { title: "Night Ferry", shot: "sea-cliff", place: "Oban, 2023", body: "Timetables, tickets and deck plans for the last sleeper crossing on the west coast.", facts: ["Print", "Signage", "3 vessels"] },
]

function views(large: boolean): CurtainView[] {
  return projects.map((project, i) => ({
    title: project.title,
    content: (
      <div className={large ? "grid h-[34rem] grid-cols-[1.1fr_1fr]" : "grid sm:min-h-[25rem] sm:grid-cols-[1.15fr_1fr]"}>
        <div className={large ? "grid content-center gap-5 p-10" : "grid content-center gap-3 p-6 sm:p-9"}>
          <p data-rise className={large ? "text-xl text-muted-foreground" : "text-sm text-muted-foreground"}>
            <span className="tabular-nums">0{i + 1}</span> <span className="mx-1">/</span> {project.place}
          </p>
          <h3 data-rise className={large ? "text-[4.5rem] leading-[0.95] font-pack-display tracking-display text-balance" : "text-display font-pack-display tracking-display text-balance"}>
            {project.title}
          </h3>
          {large ? null : (
            <p data-rise className="max-w-[40ch] text-body text-muted-foreground">
              {project.body}
            </p>
          )}
          <ul data-rise className={large ? "flex flex-wrap gap-2.5 text-lg" : "mt-1 flex flex-wrap gap-2 text-xs sm:text-sm"}>
            {project.facts.map((fact) => (
              <li key={fact} className="rounded-button border border-input px-3 py-1 text-muted-foreground">
                {fact}
              </li>
            ))}
          </ul>
        </div>
        <div data-rise className={large ? "p-5 pl-0" : "h-56 p-4 pt-0 sm:h-auto sm:p-4 sm:pl-0"}>
          <div className="relative h-full overflow-hidden rounded-card border border-border bg-muted shadow-[0_1.5rem_4rem_-1.5rem_color-mix(in_oklab,var(--primary)_70%,transparent)]">
            <img
              src={photo(project.shot)}
              alt={photoAlt(project.shot)}
              className="absolute inset-0 size-full object-cover"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
        </div>
      </div>
    ),
  }))
}

export default function Demo({ thumb, ...props }: CurtainWipeProps & { thumb?: boolean }) {
  const small = React.useMemo(() => views(false), [])
  const large = React.useMemo(() => views(true), [])
  if (thumb)
    return (
      <div className="grid place-items-center p-10">
        <CurtainWipe {...props} views={large} controls={false} autoplay={1.1} className="w-full" />
      </div>
    )
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-4xl">
        <p className="text-sm text-muted-foreground">Fieldnote Studio, case studies</p>
        <p className="mt-2 mb-6 max-w-[52ch] text-body text-muted-foreground">
          Use the arrows under the box to move between projects. It also changes by itself until you touch it.
        </p>
        <CurtainWipe {...props} views={small} autoplay={3} />
      </div>
    </div>
  )
}
