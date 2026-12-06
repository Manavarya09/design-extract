import * as React from "react"

import { photo } from "../../preview/photos"
import { MorphingCursor, type MorphingCursorProps } from "../morphing-cursor"

// A photograph filling its tile. The caption under each tile names the
// project, so the pictures carry no alt text.
function Picture({ name, small }: { name: string; small?: boolean }) {
  return <img src={photo(name, small)} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" decoding="async" draggable={false} />
}

const work = [
  { kind: "dusk", picture: "misty-lake", label: "View", title: "Saltmarsh", note: "Film for Tidewater Lodge" },
  { kind: "arch", picture: "station", label: "Play", title: "Kiln House", note: "Launch reel, 48 seconds" },
  { kind: "rings", picture: "bokeh", label: "Drag", title: "Orbit Type", note: "Specimen, drag to browse" },
] as const

const tile = "group relative block overflow-hidden rounded-card border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const link = "rounded-button px-3 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function Demo({ thumb, ...props }: MorphingCursorProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <MorphingCursor {...props} tour size={(props.size || 38) * 1.7} labelSize={(props.labelSize || 96) * 1.7} className="grid place-items-center p-10">
        <div className="grid w-full grid-cols-2 gap-7">
          {work.slice(0, 2).map((item) => (
            <div key={item.title} data-cursor-label={item.label} className="relative h-80 overflow-hidden rounded-card border border-border bg-card">
              <Picture name={item.picture} small />
            </div>
          ))}
          <div className="col-span-2 flex items-center justify-between pt-3">
            <span data-cursor="hug" className="inline-flex h-20 items-center rounded-button bg-primary px-10 text-3xl font-semibold text-primary-foreground">
              Start a project
            </span>
            <span className="flex gap-4 text-3xl font-medium">
              {["Work", "Studio"].map((name) => (
                <span key={name} data-cursor="hug" className="rounded-button px-5 py-3">
                  {name}
                </span>
              ))}
            </span>
          </div>
        </div>
      </MorphingCursor>
    )
  return (
    <MorphingCursor {...props} tour className="grid place-items-center px-6 py-14">
      <div className="w-full max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="font-pack-heading text-lg">Northlight</p>
          <nav aria-label="Studio" className="-mx-3 flex flex-wrap items-center gap-1">
            {["Work", "Studio", "Journal"].map((name) => (
              <a key={name} href={`#${name.toLowerCase()}-page`} data-cursor="hug" className={link}>
                {name}
              </a>
            ))}
          </nav>
        </div>
        <h2 className="mt-12 max-w-[18ch] text-display font-pack-display tracking-display text-balance">Films and identities for people who make things</h2>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <a
            href="#start-project"
            data-cursor="hug"
            className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Start a project
          </a>
          <p className="max-w-[44ch] text-body text-muted-foreground">Move the pointer over the pictures, the links and the button.</p>
        </div>
        <ul className="mt-10 grid gap-5 sm:grid-cols-3">
          {work.map((item) => (
            <li key={item.title}>
              <a href={`#${item.kind}-project`} data-cursor-label={item.label} className={tile}>
                <span className="relative block h-44 sm:h-56">
                  <Picture name={item.picture} />
                </span>
                <span className="block border-t border-border px-4 py-3">
                  <span className="block font-pack-heading">{item.title}</span>
                  <span className="block text-sm text-muted-foreground">{item.note}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </MorphingCursor>
  )
}
