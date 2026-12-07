import * as React from "react"

import { ExitFaster, type ExitFasterProps } from "../exit-faster"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const REMINDERS = [
  { how: "Text", when: "the day before", on: true },
  { how: "Call", when: "on the morning", on: true },
  { how: "Email", when: "a week ahead", on: false },
]

export default function Demo({ play, thumb, ...feel }: Partial<ExitFasterProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  const id = React.useId()
  const visit = VISITS[1]
  const duration = feel.duration ?? 200
  const share = feel.exitShare ?? 0.75
  const exit = Math.round(duration * share)
  const bars = [
    { label: "In", ms: duration, note: "watched, so it gets the time" },
    { label: "Out", ms: exit, note: `${Math.round(share * 100)}% of the arrival` },
  ]
  return (
    <Stage thumb={thumb} title="Reminders for a visit" hint="Press Reminders, then press it again. The panel leaves sooner than it came.">
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-xs text-muted-foreground">
        {bars.map((bar) => (
          <React.Fragment key={bar.label}>
            <dt className="font-medium text-foreground">{bar.label}</dt>
            <dd className="min-w-0">
              <div className="flex items-baseline justify-between gap-3">
                <span className="tabular-nums">{bar.ms}ms</span>
                <span className="truncate">{bar.note}</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (bar.ms / Math.max(duration, exit, 1)) * 100)}%` }} />
              </div>
            </dd>
          </React.Fragment>
        ))}
      </dl>
      {thumb ? null : (
        <div className="mt-7 flex items-center gap-3 rounded-card border border-border bg-card p-4 text-card-foreground">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {visit.what}, {visit.time}
            </p>
          </div>
          <button type="button" data-motion-trigger="" aria-expanded={open} aria-controls={id} className={`${BTN_QUIET} shrink-0`} onClick={() => setOpen((o) => !o)}>
            Reminders
          </button>
        </div>
      )}
      <div id={id} className={thumb ? "mt-6 h-36" : "mt-2 h-36"}>
        <ExitFaster {...feel} show={open}>
          <ul className="rounded-card border border-border bg-popover px-4 py-1.5 text-sm text-popover-foreground shadow-lg">
            {REMINDERS.map((r, i) => (
              <li key={r.how} className={`flex items-center gap-3 py-2.5 ${i ? "border-t border-border" : ""}`}>
                <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 shrink-0 ${r.on ? "" : "invisible"}`} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8.5l3.2 3.2L13 4.8" />
                </svg>
                <span className="font-medium">{r.how}</span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{r.when}</span>
                <span className="shrink-0 text-muted-foreground">{r.on ? "On" : "Off"}</span>
              </li>
            ))}
          </ul>
        </ExitFaster>
      </div>
    </Stage>
  )
}
