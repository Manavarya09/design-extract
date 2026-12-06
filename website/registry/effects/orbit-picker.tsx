"use client"

// designlang effects: Orbit picker.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A set of things laid out as planets on rings round a hub. The ring lines
// turn slowly, each planet takes its colour from where it sits between the
// two accents, and picking one sends rings out from it and opens a note
// beside it. Chips under the map dim every planet outside a group.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFrame, useInView, useReducedMotion } from "./lib/fx"

export type OrbitItem = {
  /** The name, shown in the note and read out for the planet. */
  label: string
  /** A sentence shown in the note. */
  detail?: string
  /** The group a chip filters by. */
  group?: string
  /** What sits on the planet. Without it the first two letters are used. */
  icon?: React.ReactNode
}

export type OrbitPickerProps = {
  /** The planets, most important first: the first ones sit nearest the hub. */
  items?: OrbitItem[]
  /** How many planets a ring holds. */
  perRing?: number
  /** Radius of the innermost ring, as a share of the outermost. */
  inner?: number
  /** Seconds the ring lines take to turn once. 0 holds them still. */
  spin?: number
  /** Seconds between picks made by itself, until someone picks. 0 turns it off. */
  autoplay?: number
  /** Colour of the planets on the left. Any CSS colour. */
  color?: string
  /** Colour of the planets on the right. */
  colorTo?: string
  /** Show the group chips under the map. */
  filters?: boolean
  /** What sits in the hub. */
  center?: React.ReactNode
  /** The accessible name of the whole map. */
  label?: string
  className?: string
}

const DEFAULT_ITEMS: OrbitItem[] = [
  { label: "Bookings", detail: "Patients pick a time from the gaps you open.", group: "Diary" },
  { label: "Reminders", detail: "A text the day before, confirmed with one tap.", group: "Messages" },
  { label: "Waiting list", detail: "A freed slot is offered to the next person.", group: "Diary" },
  { label: "Payments", detail: "Deposits taken when the visit is booked.", group: "Admin" },
  { label: "Reports", detail: "Missed visits and busy hours, every month.", group: "Admin" },
  { label: "Email", detail: "Confirmations and receipts by email.", group: "Messages" },
  { label: "Rooms", detail: "Each room keeps its own diary.", group: "Diary" },
  { label: "Staff", detail: "Rotas and time off in one place.", group: "Admin" },
  { label: "Forms", detail: "Intake forms filled in before the visit.", group: "Messages" },
  { label: "Video", detail: "Visits by video when travel is hard.", group: "Diary" },
]

const round = (n: number) => Math.round(n * 1000) / 1000
const radiusOf0 = (rings: number, inner: number) => (rings === 1 ? 0.8 : inner)

export function OrbitPicker({
  items = DEFAULT_ITEMS,
  perRing = 5,
  inner = 0.42,
  spin = 40,
  autoplay = 2.6,
  color = "var(--primary)",
  colorTo = "var(--ring)",
  filters = true,
  center,
  label = "Features",
  className,
}: OrbitPickerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const lines = React.useRef<(HTMLSpanElement | null)[]>([])
  const note = React.useRef<HTMLDivElement>(null)
  const noteId = React.useId()
  const reduced = useReducedMotion()
  const inView = useInView(root)
  const [picked, setPicked] = React.useState(-1)
  const [groups, setGroups] = React.useState<string[]>([])
  const [touched, setTouched] = React.useState(false)

  const each = Math.max(1, Math.round(perRing))
  const rings = Math.max(1, Math.ceil(items.length / each))
  // Planets shrink when the rings or their neighbours come too close to fit.
  const size = round(
    Math.max(5, Math.min(12.5, rings > 1 ? (((1 - inner) * 42) / (rings - 1)) * 0.84 : 12.5, 2 * radiusOf0(rings, inner) * 42 * Math.sin(Math.PI / Math.min(each, Math.max(1, items.length))) * 0.84))
  )
  const radiusOf = (ring: number) => (rings === 1 ? 0.8 : inner + (1 - inner) * (ring / (rings - 1)))

  // Where every planet sits, in percent of the square. Alternate rings are
  // turned half a step so planets never line up along a spoke.
  const planets = React.useMemo(
    () =>
      items.map((item, i) => {
        const ring = Math.floor(i / each)
        const inRing = Math.min(each, items.length - ring * each)
        const angle = ((i % each) / inRing) * Math.PI * 2 + (ring % 2 ? Math.PI / inRing : 0) - Math.PI / 2
        const radius = rings === 1 ? 0.8 : inner + (1 - inner) * (ring / (rings - 1))
        const x = Math.cos(angle) * radius
        const y = Math.sin(angle) * radius
        return {
          item,
          left: round(50 + x * 42),
          top: round(50 + y * 42),
          tone: `color-mix(in oklab, ${colorTo} ${Math.round((x * 0.5 + 0.5) * 100)}%, ${color})`,
        }
      }),
    [items, each, rings, inner, color, colorTo]
  )

  const allGroups = React.useMemo(() => Array.from(new Set(items.map((item) => item.group).filter(Boolean))) as string[], [items])
  const allowed = (item: OrbitItem) => groups.length === 0 || (item.group !== undefined && groups.includes(item.group))
  const current = picked >= 0 && picked < planets.length ? planets[picked] : null

  // The ring lines turn, each at its own pace, alternate ones the other way.
  useFrame(
    root,
    (time) => {
      if (!spin) return
      lines.current.forEach((line, ring) => {
        if (line) line.style.rotate = `${((time / spin) * 360 * (ring % 2 ? -1 : 1)) / (1 + ring * 0.35)}deg`
      })
    },
    !reduced && spin > 0
  )

  // Until someone picks, it shows itself off: one planet after another.
  React.useEffect(() => {
    if (!autoplay || reduced || touched || !inView || planets.length === 0) return
    const stride = planets.length > 3 ? Math.max(1, Math.round(planets.length * 0.38)) : 1
    const next = () =>
      setPicked((now) => {
        if (now < 0) return 1 % planets.length
        for (let step = 1; step <= planets.length; step++) {
          const index = (now + stride * step) % planets.length
          if (index !== now) return index
        }
        return now
      })
    // The first pick comes soon; after that it keeps the asked-for pace.
    const first = window.setTimeout(next, 700)
    const timer = window.setInterval(next, autoplay * 1000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [autoplay, reduced, touched, inView, planets.length])

  // The note springs out of the planet when it first opens.
  const wasOpen = React.useRef(false)
  React.useEffect(() => {
    const open = current !== null
    if (open && !wasOpen.current && !reduced && note.current?.animate) {
      note.current.animate(
        [
          { opacity: 0, scale: "0.6" },
          { opacity: 1, scale: "1" },
        ],
        { duration: 360, easing: "cubic-bezier(0.2, 1.5, 0.4, 1)" }
      )
    }
    wasOpen.current = open
  }, [current, reduced])

  const pick = (index: number) => {
    setTouched(true)
    setPicked((now) => (now === index ? -1 : index))
  }
  const toggleGroup = (group: string) => {
    setTouched(true)
    setPicked(-1)
    setGroups((now) => (now.includes(group) ? now.filter((g) => g !== group) : now.concat(group)))
  }

  const above = current ? current.top > 30 : true
  const shift = current ? (current.left < 32 ? "-18%" : current.left > 68 ? "-82%" : "-50%") : "-50%"

  return (
    <div
      className={cn("grid w-full justify-items-center gap-6", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && picked !== -1) {
          setTouched(true)
          setPicked(-1)
        }
      }}
    >
      <div ref={root} role="group" aria-label={label} className="@container relative isolate aspect-square w-full">
        <div aria-hidden="true" className="pointer-events-none absolute inset-[8%] -z-10 rounded-full" style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${color} 26%, transparent), transparent)` }} />
        {Array.from({ length: rings }, (_, ring) => (
          <span
            key={ring}
            ref={(el) => void (lines.current[ring] = el)}
            aria-hidden="true"
            className="pointer-events-none absolute -z-10 rounded-full border-[1.5px] border-foreground/45"
            style={{
              inset: `${round(50 - radiusOf(ring) * 42)}%`,
              maskImage: `conic-gradient(from ${Math.round((ring / rings) * 360)}deg, transparent 4%, black 42%, transparent 58%, black 82%, transparent 96%)`,
              WebkitMaskImage: `conic-gradient(from ${Math.round((ring / rings) * 360)}deg, transparent 4%, black 42%, transparent 58%, black 82%, transparent 96%)`,
            }}
          />
        ))}

        <div
          className="absolute top-1/2 left-1/2 grid w-[17%] -translate-1/2 place-items-center rounded-full bg-primary text-[3.6cqw] font-pack-heading text-primary-foreground aspect-square"
          style={{ boxShadow: `0 0 0 0.9cqw color-mix(in oklab, ${color} 22%, transparent), 0 0 9cqw color-mix(in oklab, ${color} 70%, transparent)` }}
        >
          {center}
        </div>

        {planets.map(({ item, left, top, tone }, index) => {
          const on = index === picked
          const live = allowed(item)
          return (
            <button
              key={`${item.label}-${index}`}
              type="button"
              disabled={!live}
              aria-label={item.label}
              aria-pressed={on}
              aria-describedby={on ? noteId : undefined}
              onClick={() => pick(index)}
              className={cn(
                "group absolute grid aspect-square -translate-1/2 place-items-center rounded-full bg-card font-medium text-foreground transition-[scale,opacity] duration-300 ease-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
                live ? "cursor-pointer hover:scale-110" : "scale-75 opacity-25",
                on && "z-10 scale-115 hover:scale-115"
              )}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${size}%`,
                fontSize: `${round(size * 0.25)}cqw`,
                border: `2px solid ${tone}`,
                backgroundImage: `radial-gradient(circle at 32% 26%, color-mix(in oklab, ${tone} ${on ? 78 : 50}%, transparent), color-mix(in oklab, ${tone} ${on ? 30 : 12}%, transparent) 80%)`,
                boxShadow: `0 0 ${on ? 6 : 3.6}cqw color-mix(in oklab, ${tone} ${on ? 80 : 50}%, transparent), inset 0 0 1.6cqw color-mix(in oklab, ${tone} 45%, transparent)`,
              }}
            >
              {[0, 1, 2].map((halo) => (
                <span
                  key={halo}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full border transition-[scale,opacity] duration-500 ease-out motion-reduce:transition-none"
                  style={{
                    borderColor: tone,
                    scale: on ? String(1.32 + halo * 0.3) : "1",
                    opacity: on ? [0.7, 0.4, 0.16][halo] : 0,
                    transitionDelay: on ? `${halo * 70}ms` : "0ms",
                  }}
                />
              ))}
              <span aria-hidden="true" className="grid size-[52%] place-items-center [&>svg]:size-full">
                {item.icon ?? item.label.slice(0, 2)}
              </span>
            </button>
          )
        })}

        {current ? (
          <div
            className="pointer-events-none absolute z-20 w-[min(15rem,64%)] transition-[left,top] duration-300 ease-out motion-reduce:transition-none"
            style={{ left: `${current.left}%`, top: `${current.top}%`, translate: `${shift} ${above ? `calc(-100% - ${round(size * 0.95)}cqw)` : `${round(size * 0.95)}cqw`}` }}
          >
            <div
              ref={note}
              id={noteId}
              role="status"
              aria-live={touched ? "polite" : "off"}
              className={cn("rounded-card border border-border bg-card p-3.5 text-left text-card-foreground", above ? "origin-bottom" : "origin-top")}
              style={{ boxShadow: `0 0 0 1px color-mix(in oklab, ${current.tone} 40%, transparent), 0 18px 40px -12px color-mix(in oklab, ${current.tone} 55%, transparent)` }}
            >
              <p className="flex items-center justify-between gap-3 text-sm font-pack-heading">
                {current.item.label}
                {current.item.group ? (
                  <span className="rounded-full border border-border px-2 py-0.5 text-[0.6875rem] font-normal text-muted-foreground">{current.item.group}</span>
                ) : null}
              </p>
              {current.item.detail ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{current.item.detail}</p> : null}
            </div>
          </div>
        ) : null}
      </div>

      {filters && allGroups.length > 1 ? (
        <div role="group" aria-label="Show only" className="flex flex-wrap justify-center gap-2">
          {allGroups.map((group) => {
            const on = groups.includes(group)
            return (
              <button
                key={group}
                type="button"
                aria-pressed={on}
                onClick={() => toggleGroup(group)}
                className={cn(
                  "h-8 rounded-button border px-3.5 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  on ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-input"
                )}
              >
                {group}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
