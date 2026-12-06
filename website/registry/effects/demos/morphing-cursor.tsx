import * as React from "react"

import { MorphingCursor, type MorphingCursorProps } from "../morphing-cursor"

const mix = (a: string, share: number, b = "transparent") => `color-mix(in oklab, ${a} ${share}%, ${b})`
const P = "var(--primary)"
const R = "var(--ring)"
const C = "var(--card)"
const B = "var(--background)"

// Three pictures drawn with gradients: a low sun over hills, an arch, and rings.
function Picture({ kind }: { kind: "dusk" | "arch" | "rings" }) {
  if (kind === "dusk")
    return (
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          background: `radial-gradient(circle at 68% 40%, ${R} 0 9%, transparent 9.6%), radial-gradient(circle at 68% 40%, ${mix(R, 55)}, transparent 46%), linear-gradient(to bottom, ${mix(P, 35, B)}, ${mix(P, 75, C)} 58%, ${mix(R, 45, P)})`,
        }}
      >
        <div className="absolute -bottom-[38%] -left-[20%] h-[70%] w-[90%] rounded-[50%]" style={{ background: mix(P, 55, B) }} />
        <div className="absolute -right-[30%] -bottom-[46%] h-[72%] w-[110%] rounded-[50%]" style={{ background: mix(P, 28, B) }} />
      </div>
    )
  if (kind === "arch")
    return (
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ background: `radial-gradient(circle at 20% 10%, ${mix(R, 40)}, transparent 55%), linear-gradient(160deg, ${mix(P, 30, C)}, ${mix(P, 8, B)})` }}
      >
        <div
          className="absolute bottom-0 left-[18%] h-[72%] w-[38%] rounded-t-full"
          style={{ background: `linear-gradient(to bottom, ${P}, ${mix(P, 45, B)})`, boxShadow: `0 0 60px ${mix(P, 60)}` }}
        />
        <div className="absolute bottom-0 left-[50%] h-[46%] w-[26%] rounded-t-full" style={{ background: `linear-gradient(to bottom, ${R}, ${mix(R, 35, B)})` }} />
        <div className="absolute top-[16%] right-[14%] aspect-square w-[13%] rounded-full" style={{ background: mix(R, 80, C) }} />
      </div>
    )
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(circle at 78% 22%, ${mix(R, 70)}, transparent 38%), repeating-radial-gradient(circle at 26% 78%, ${mix(P, 70, C)} 0 14px, ${mix(P, 22, B)} 14px 28px)`,
      }}
    />
  )
}

const work = [
  { kind: "dusk", label: "View", title: "Saltmarsh", note: "Film for Tidewater Lodge" },
  { kind: "arch", label: "Play", title: "Kiln House", note: "Launch reel, 48 seconds" },
  { kind: "rings", label: "Drag", title: "Orbit Type", note: "Specimen, drag to browse" },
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
              <Picture kind={item.kind} />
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
                  <Picture kind={item.kind} />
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
