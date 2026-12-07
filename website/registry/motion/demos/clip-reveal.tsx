import * as React from "react"

import { ClipReveal, type ClipRevealProps } from "../clip-reveal"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Stage, VISITS } from "./_harbor"

const ROOMS = ["Room 1", "Room 2", "Room 3"]
const KINDS = ["Check-up", "Filling", "Hygienist"]
const CHIP = "inline-flex h-8 cursor-pointer items-center rounded-button border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function Demo({ play, thumb, ...feel }: Partial<ClipRevealProps> & { play?: number; thumb?: boolean }) {
  const id = React.useId()
  const [open, setOpen] = React.useState(false)
  const [on, setOn] = React.useState<string[]>(["Room 2"])
  usePlay(play, () => setOpen((o) => !o))
  const toggle = (name: string) => setOn((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]))
  const group = (label: string, names: string[]) => (
    <div role="group" aria-label={label}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={on.includes(name)}
            onClick={() => toggle(name)}
            className={`${CHIP} ${on.includes(name) ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background text-foreground"}`}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
  return (
    <Stage thumb={thumb} title="Filter the diary" hint="Press Filters. Press it again while the panel is still opening." zoom={1.4}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">Thursday morning, 4 visits</p>
        <button type="button" data-motion-trigger="" aria-expanded={open} aria-controls={id} className={BTN_QUIET} onClick={() => setOpen((o) => !o)}>
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
            <path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Filters
        </button>
      </div>
      <div className="relative mt-3">
        <ClipReveal {...feel} show={open} id={id} className="absolute inset-0 z-10">
          <div className="grid h-full content-start gap-4 rounded-card border border-border bg-popover p-4 text-popover-foreground">
            {group("Room", ROOMS)}
            {group("Visit", KINDS)}
          </div>
        </ClipReveal>
        <ul className="divide-y divide-border rounded-card border border-border bg-card px-4 text-sm text-card-foreground">
          {VISITS.slice(0, 4).map((v) => (
            <li key={v.id} className="flex items-baseline justify-between gap-4 py-3">
              <span className="min-w-0 truncate">
                {v.name}
                <span className="text-muted-foreground">{`, ${v.what}`}</span>
              </span>
              <span className="text-muted-foreground tabular-nums">{v.time}</span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  )
}
