import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { photo } from "../../preview/photos"
import { CounterScrollColumns, type CounterScrollColumnsProps } from "../counter-scroll-columns"

const work = [
  ["Saltmarsh Library", "2025"],
  ["Orbit Coffee", "2025"],
  ["Hollin Ridge", "2024"],
  ["Tide Rooms", "2024"],
  ["Pale Fire Records", "2024"],
  ["Stack House", "2023"],
  ["Lantern Quarter", "2023"],
  ["Ribbon Works", "2023"],
  ["Low Sun Bakery", "2022"],
  ["Night Ferry", "2022"],
  ["Common Thread", "2021"],
  ["Halfmoon Press", "2021"],
]
// One photograph a project, in the same order. The name under each card says
// what it is, so the pictures carry no alt text.
const pictures = ["blue-bay", "latte", "cloud-peak", "forest-coast", "bridge-night", "terrarium", "golden-hills", "raspberries", "strawberries", "fjord", "cloud-forest", "peak-in-cloud"]

function Cards({ large = false }: { large?: boolean }) {
  return work.map(([name, year], i) => (
    <a
      key={name}
      href={`#work-${i + 1}`}
      className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-card shadow-[0_1.5rem_3rem_-1.75rem_color-mix(in_oklab,var(--primary)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="block min-h-0 flex-1">
        <img src={photo(pictures[i], large)} alt="" className="size-full object-cover" loading="lazy" decoding="async" draggable={false} />
      </span>
      <span className={large ? "flex items-baseline justify-between gap-2 px-4 py-3 text-lg" : "flex items-baseline justify-between gap-2 px-3 py-2.5 text-xs sm:text-sm"}>
        <span className="truncate font-medium">{name}</span>
        <span className="text-muted-foreground tabular-nums">{year}</span>
      </span>
    </a>
  ))
}

const panel =
  "rounded-card border border-border bg-card shadow-[0_0_0_1px_color-mix(in_oklab,var(--ring)_25%,transparent),0_2rem_5rem_-1rem_color-mix(in_oklab,var(--primary)_75%,transparent)]"

export default function Demo({ thumb, ...props }: CounterScrollColumnsProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <ScrollBox className="h-[630px]" label="Project cards in columns that travel in opposite directions">
        <div className="px-8">
          <CounterScrollColumns
            {...props}
            caption={
              <div className={`${panel} px-9 py-7 text-center`}>
                <p className="text-[3.25rem] leading-none font-pack-display tracking-display">Selected work</p>
                <p className="mt-3 text-xl text-muted-foreground">Twelve projects, 2021 to 2025</p>
              </div>
            }
          >
            {Cards({ large: true })}
          </CounterScrollColumns>
        </div>
      </ScrollBox>
    )

  return (
    <ScrollBox className="h-[36rem]" label="Fieldnote Studio, selected work; scroll to move the columns">
      <div className="mx-auto max-w-5xl px-6">
        <div className="pt-12 pb-10">
          <p className="text-sm text-muted-foreground">Fieldnote Studio</p>
          <h2 className="mt-3 max-w-[18ch] text-display font-pack-display tracking-display text-balance">Identity and print for places with a story</h2>
          <p className="mt-4 text-body text-muted-foreground">Scroll this panel. The columns pass each other while the section stays put.</p>
        </div>
        <CounterScrollColumns
          {...props}
          caption={
            <div className={`${panel} max-w-[17rem] p-5 text-center sm:p-6`}>
              <p className="text-sm text-muted-foreground">2021 to 2025</p>
              <h3 className="mt-1 text-title font-pack-heading">Selected work</h3>
              <p className="mt-2 text-sm text-muted-foreground">Twelve projects for libraries, bakeries, record labels and one ferry.</p>
              <a
                href="#all-work"
                className="mt-4 inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                See every project
              </a>
            </div>
          }
        >
          {Cards({})}
        </CounterScrollColumns>
        <div className="py-14">
          <p className="max-w-[26ch] text-title font-pack-heading text-balance">Each project starts with a week on site, a notebook and a camera.</p>
        </div>
      </div>
    </ScrollBox>
  )
}
