import * as React from "react"

import { Kbd, KbdGroup } from "../kbd"

const Cmd = (
  <Kbd label="Command">⌘</Kbd>
)

function Arrow({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}
const left = "M10 6H2M5.5 2.5 2 6l3.5 3.5"
const right = "M2 6h8M6.5 2.5 10 6 6.5 9.5"
const up = "M6 10V2M2.5 5.5 6 2l3.5 3.5"
const down = "M6 2v8M2.5 6.5 6 10l3.5-3.5"

type Row = { action: string; keys: React.ReactNode }

const calendar: Row[] = [
  { action: "New visit", keys: <Kbd>N</Kbd> },
  { action: "Go to today", keys: <Kbd>T</Kbd> },
  {
    action: "Previous or next day",
    keys: (
      <KbdGroup>
        <Kbd label="Left arrow"><Arrow d={left} /></Kbd>
        <Kbd label="Right arrow"><Arrow d={right} /></Kbd>
      </KbdGroup>
    ),
  },
  {
    action: "Move a visit earlier or later",
    keys: (
      <KbdGroup separator="+">
        <Kbd label="Option">⌥</Kbd>
        <KbdGroup>
          <Kbd label="Up arrow"><Arrow d={up} /></Kbd>
          <Kbd label="Down arrow"><Arrow d={down} /></Kbd>
        </KbdGroup>
      </KbdGroup>
    ),
  },
  { action: "Day, week or room view", keys: <KbdGroup><Kbd>1</Kbd><Kbd>2</Kbd><Kbd>3</Kbd></KbdGroup> },
  { action: "Cancel the selected visit", keys: <Kbd label="Delete">⌫</Kbd> },
]

const everywhere: Row[] = [
  { action: "Find a patient", keys: <KbdGroup>{Cmd}<Kbd>K</Kbd></KbdGroup> },
  { action: "Save changes", keys: <KbdGroup>{Cmd}<Kbd>S</Kbd></KbdGroup> },
  { action: "Undo", keys: <KbdGroup>{Cmd}<Kbd>Z</Kbd></KbdGroup> },
  { action: "Go to the waiting list", keys: <KbdGroup separator="then"><Kbd>G</Kbd><Kbd>W</Kbd></KbdGroup> },
  { action: "Go to reminders", keys: <KbdGroup separator="then"><Kbd>G</Kbd><Kbd>R</Kbd></KbdGroup> },
  { action: "Close a panel", keys: <Kbd>Esc</Kbd> },
]

function Section({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section>
      <h3 className="text-sm font-pack-heading">{title}</h3>
      <dl className="mt-3 divide-y divide-border border-t border-border">
        {rows.map((row) => (
          <div key={row.action} className="flex min-h-11 items-center justify-between gap-4 py-2">
            <dt className="text-sm text-muted-foreground">{row.action}</dt>
            <dd className="shrink-0 text-muted-foreground">{row.keys}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function KbdDemo() {
  return (
    <div className="grid gap-6">
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-border px-5 py-4 sm:px-7">
          <div>
            <h2 className="text-lg font-pack-heading">Keyboard shortcuts</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Harbor at the front desk, without reaching for the mouse.
            </p>
          </div>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            Open this list with <Kbd>?</Kbd>
          </p>
        </header>
        <div className="grid gap-x-12 gap-y-8 px-5 py-6 sm:px-7 md:grid-cols-2">
          <Section title="Calendar" rows={calendar} />
          <Section title="Everywhere" rows={everywhere} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex h-11 items-center gap-2.5 rounded-button border border-input bg-background px-3 text-sm text-muted-foreground">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <span className="min-w-0 flex-1 truncate">Find a patient</span>
          <KbdGroup>
            <Kbd size="sm" label="Command">⌘</Kbd>
            <Kbd size="sm">K</Kbd>
          </KbdGroup>
        </div>

        <div className="flex h-11 items-center justify-between gap-3 rounded-button bg-foreground px-3.5 text-sm text-background">
          <span className="font-medium">Visit moved to 10:30</span>
          <span className="flex items-center gap-2">
            Undo
            <KbdGroup>
              <Kbd size="sm" tone="inverted" label="Command">⌘</Kbd>
              <Kbd size="sm" tone="inverted">Z</Kbd>
            </KbdGroup>
          </span>
        </div>

        <div className="flex h-11 items-center justify-between gap-3 rounded-button border border-border bg-card px-3.5 text-sm">
          <span className="text-muted-foreground">Sizes</span>
          <span className="flex items-center gap-3">
            <KbdGroup separator="+">
              <Kbd size="sm">Ctrl</Kbd>
              <Kbd size="sm">Enter</Kbd>
            </KbdGroup>
            <KbdGroup separator="+">
              <Kbd>Shift</Kbd>
              <Kbd>Tab</Kbd>
            </KbdGroup>
          </span>
        </div>
      </div>
    </div>
  )
}
