// Written for this library by the designlang author; no third-party code.
import * as React from "react"

import { BottomSheet, type BottomSheetProps } from "../bottom-sheet"

const DAYS = [
  { key: "wed", name: "Wed", date: "13" },
  { key: "thu", name: "Thu", date: "14" },
  { key: "fri", name: "Fri", date: "15" },
  { key: "mon", name: "Mon", date: "18" },
]
const DAY_NAMES: Record<string, string> = { wed: "Wednesday 13 May", thu: "Thursday 14 May", fri: "Friday 15 May", mon: "Monday 18 May" }
const SLOTS = ["9:00", "9:40", "10:20", "11:00", "13:30", "14:10"]
const TAKEN: Record<string, string[]> = { wed: ["9:00", "9:40", "13:30"], thu: ["9:40"], fri: ["10:20", "14:10"], mon: [] }

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const PICK = "rounded-xl border text-center font-medium tabular-nums disabled:opacity-40"
const picked = (on: boolean) => (on ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:border-input")

// The screen behind the sheet: a clinic's booking page, drawn.
function Screen({ booked, onOpen }: { booked: string; onOpen: () => void }) {
  return (
    <div className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between text-sm">
        <p className="font-semibold">Tidewater Dental</p>
        <p className="text-muted-foreground">Room 2</p>
      </div>
      <div className="mt-5 flex items-center gap-4 rounded-card border border-border bg-card p-4">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
          MO
        </span>
        <div className="min-w-0">
          <p className="font-medium">Check-up with MO</p>
          <p className="text-sm text-muted-foreground">Dentist, 30 minutes</p>
        </div>
      </div>
      <dl className="mt-4 grid gap-px overflow-hidden rounded-card border border-border bg-border text-sm">
        {[
          ["Your visit", booked],
          ["Where", "14 Quay Street, first floor"],
          ["Bring", "Nothing. Your notes are on file."],
        ].map(([term, value]) => (
          <div key={term} className="flex items-baseline justify-between gap-4 bg-card px-4 py-3">
            <dt className="shrink-0 text-muted-foreground">{term}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={onOpen} className={`mt-auto h-12 rounded-button border border-input bg-background font-medium text-foreground hover:bg-card ${FOCUS}`}>
        Change the time
      </button>
    </div>
  )
}

export default function Demo({ thumb, ...props }: Partial<BottomSheetProps> & { thumb?: boolean }) {
  // It is open when the page loads, so the rise is seen; that first showing
  // does not take the focus. Opened by hand, it does.
  const [open, setOpen] = React.useState(true)
  const [byHand, setByHand] = React.useState(false)
  const [day, setDay] = React.useState("thu")
  const [slot, setSlot] = React.useState("10:20")
  const [booked, setBooked] = React.useState("Not booked yet")
  const show = () => {
    setByHand(true)
    setOpen(true)
  }

  // On a card it opens and closes by itself.
  React.useEffect(() => {
    if (!thumb || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let timer = 0
    const turn = (next: boolean) => {
      setOpen(next)
      timer = window.setTimeout(() => turn(!next), next ? 3400 : 1100)
    }
    timer = window.setTimeout(() => turn(false), 3400)
    return () => window.clearTimeout(timer)
  }, [thumb])

  const taken = TAKEN[day] || []
  const sheet = (
    <BottomSheet {...props} open={open} onClose={() => setOpen(false)} label="Choose a time" contained autoFocus={byHand && !thumb}>
      <div className="px-5 pt-2 pb-5">
        <p className="pr-10 text-lg font-semibold tracking-tight">Choose a time</p>
        <p className="mt-0.5 text-sm text-muted-foreground">Check-up, 30 minutes</p>
        <div className="mt-4 grid grid-cols-4 gap-2" role="group" aria-label="Day">
          {DAYS.map((d) => (
            <button
              key={d.key}
              type="button"
              aria-pressed={d.key === day}
              onClick={() => {
                setDay(d.key)
                if ((TAKEN[d.key] || []).includes(slot)) setSlot("11:00")
              }}
              className={`${PICK} py-2 ${picked(d.key === day)} ${FOCUS}`}
            >
              <span className="block text-xs opacity-70">{d.name}</span>
              <span className="block text-base">{d.date}</span>
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Time">
          {SLOTS.map((time) => (
            <button
              key={time}
              type="button"
              aria-pressed={time === slot}
              disabled={taken.includes(time)}
              onClick={() => setSlot(time)}
              className={`${PICK} h-11 text-sm ${picked(time === slot)} ${FOCUS}`}
            >
              {time}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setBooked(`${DAY_NAMES[day]}, ${slot}`)
            setOpen(false)
          }}
          className={`mt-4 h-12 w-full rounded-button bg-primary font-semibold text-primary-foreground ${FOCUS}`}
        >
          Book {slot}
        </button>
        <p className="mt-3 text-center text-xs text-muted-foreground">Free to change up to 24 hours before.</p>
      </div>
    </BottomSheet>
  )

  if (thumb)
    return (
      <div className="grid h-[630px] place-items-center overflow-hidden">
        <div className="relative h-[30rem] w-[27rem] overflow-hidden rounded-[2rem] border border-border bg-background" style={{ zoom: 1.25 }}>
          <Screen booked={booked} onOpen={show} />
          {sheet}
        </div>
      </div>
    )

  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="grid w-full max-w-4xl items-center gap-10 lg:grid-cols-[1fr_24rem] lg:gap-16">
        <div>
          <p className="text-sm text-muted-foreground">Tidewater Dental, online booking</p>
          <h2 className="mt-3 max-w-[15ch] text-title font-pack-heading text-balance">Change a visit without leaving the page</h2>
          <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
            Drag the handle down and let go, or flick it. A short drag settles back. Escape and a press outside close it as well.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button type="button" onClick={show} className={`h-11 rounded-button bg-primary px-5 font-medium text-primary-foreground ${FOCUS}`}>
              Open the sheet
            </button>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {booked === "Not booked yet" ? booked : `Booked for ${booked}`}
            </p>
          </div>
        </div>
        <div className="relative mx-auto h-[36rem] w-full max-w-[24rem] overflow-hidden rounded-[2rem] border border-border bg-background shadow-[0_40px_80px_-50px_color-mix(in_oklab,var(--primary)_70%,transparent)]">
          <Screen booked={booked} onOpen={show} />
          {sheet}
        </div>
      </div>
    </div>
  )
}
