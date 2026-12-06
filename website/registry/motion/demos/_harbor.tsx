// The furniture the motion demos share: a stage with the Harbor heading, and
// the made-up clinic's people and visits. Demo content only; nothing a motion
// installs imports this.

import * as React from "react"

import { cn } from "@/lib/utils"

export type Visit = { id: string; name: string; initials: string; time: string; what: string; room: string; note: string }

export const VISITS: Visit[] = [
  { id: "ao", name: "Ada Okafor", initials: "AO", time: "09:40", what: "Check-up", room: "Room 2", note: "First visit since March. Asked for a morning slot." },
  { id: "tb", name: "Tomas Brandt", initials: "TB", time: "10:10", what: "Filling", room: "Room 1", note: "Allow forty minutes. Prefers a text reminder to a call." },
  { id: "ml", name: "Mei Lindqvist", initials: "ML", time: "10:50", what: "Hygienist", room: "Room 3", note: "Moved from Tuesday. No follow-up needed." },
  { id: "rs", name: "Ravi Sandhu", initials: "RS", time: "11:30", what: "Consultation", room: "Room 2", note: "New patient. Forms are filled in online." },
  { id: "ic", name: "Ines Carvalho", initials: "IC", time: "12:00", what: "X-ray review", room: "Room 1", note: "Results arrived on Monday. Ten minutes is enough." },
  { id: "jn", name: "Jonas Nyberg", initials: "JN", time: "13:20", what: "Check-up", room: "Room 3", note: "On the waiting list for an earlier time." },
]

/** A filled button, and a quiet one. Colours come from the theme. */
export const BTN = "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
export const BTN_QUIET = "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/** Initials in a circle: the demos have no photographs of people. */
export function Initials({ children, className }: { children: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-full border border-border bg-secondary text-xs font-semibold text-secondary-foreground", className)}>
      {children}
    </span>
  )
}

/**
 * The page around a demo. On a motion's own page: the Harbor line, a title,
 * one line saying what to do, then the furniture. On a card on /library
 * (thumb): the furniture alone, enlarged to fill the card. It is enlarged by
 * setting the page's root font size from the frame's width, not with a transform: a motion that
 * measures where things are would be thrown off by a scaled parent.
 */
export function Stage({ thumb, title, hint, children, zoom = 1.5, className }: { thumb?: boolean; title: string; hint: string; children: React.ReactNode; zoom?: number; className?: string }) {
  if (thumb) {
    return (
      <div className="grid h-screen place-items-center overflow-hidden">
        <style>{`html{font-size:calc(100vw * ${zoom} / 46)}`}</style>
        <div className={cn("w-[26rem]", className)}>
          {children}
        </div>
      </div>
    )
  }
  return (
    <div className="grid min-h-[34rem] content-start justify-items-center px-6 py-14">
      <div className="w-full max-w-xl min-w-0">
        <p className="text-sm text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-2 text-title font-pack-display tracking-display text-balance">{title}</h2>
        <p className="mt-3 mb-8 text-sm text-muted-foreground">{hint}</p>
        <div className={className}>{children}</div>
      </div>
    </div>
  )
}
