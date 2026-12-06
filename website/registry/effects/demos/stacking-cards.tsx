import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { useFrame, useReducedMotion } from "../lib/fx"
import { StackingCards, type StackingCardsProps } from "../stacking-cards"

const art = "h-24 w-full sm:h-44"

// A week of slots with one picked.
function BookingArt({ className = art }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="1" y="1" width="198" height="138" rx="10" className="fill-background stroke-border" />
      <rect x="14" y="14" width="60" height="7" rx="3.5" className="fill-muted-foreground" opacity="0.5" />
      {Array.from({ length: 15 }, (_, i) => {
        const picked = i === 7
        return (
          <rect
            key={i}
            x={14 + (i % 5) * 35.5}
            y={34 + Math.floor(i / 5) * 32}
            width="30"
            height="24"
            rx="5"
            className={picked ? "fill-primary" : i % 4 === 1 ? "fill-border" : "fill-card stroke-input"}
          />
        )
      })}
      <path d="m94 78 4 4 7-8" className="fill-none stroke-primary-foreground" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// A text message with a confirm button.
function ReminderArt({ className = art }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="58" y="1" width="84" height="138" rx="14" className="fill-background stroke-input" />
      <rect x="88" y="9" width="24" height="5" rx="2.5" className="fill-border" />
      <rect x="67" y="30" width="58" height="34" rx="9" className="fill-card stroke-border" />
      <rect x="74" y="39" width="42" height="5" rx="2.5" className="fill-muted-foreground" opacity="0.6" />
      <rect x="74" y="50" width="30" height="5" rx="2.5" className="fill-muted-foreground" opacity="0.35" />
      <rect x="83" y="74" width="50" height="24" rx="9" className="fill-primary" />
      <path d="m101 86 5 5 9-10" className="fill-none stroke-primary-foreground" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="76" y="118" width="48" height="5" rx="2.5" className="fill-border" />
    </svg>
  )
}

// A list where the next person moves into the freed slot.
function WaitingArt({ className = art }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="1" y="1" width="198" height="138" rx="10" className="fill-background stroke-border" />
      <rect x="14" y="16" width="130" height="28" rx="7" className="fill-none stroke-input" strokeDasharray="5 4" />
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x="14" y={58 + i * 36} width="130" height="28" rx="7" className={i ? "fill-card stroke-border" : "fill-primary"} />
          <circle cx="30" cy={72 + i * 36} r="6" className={i ? "fill-border" : "fill-primary-foreground"} opacity={i ? 1 : 0.9} />
          <rect x="44" y={69 + i * 36} width={i ? 48 : 64} height="6" rx="3" className={i ? "fill-muted-foreground" : "fill-primary-foreground"} opacity={i ? 0.5 : 0.9} />
        </g>
      ))}
      <path d="M170 82V34m-12 13 12-13 12 13" className="fill-none stroke-foreground" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// A day of appointments as bars on a time line.
function DayArt({ className = art }: { className?: string }) {
  const bars = [
    [14, 44],
    [62, 30],
    [96, 52],
    [152, 34],
  ]
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden="true">
      <rect x="1" y="1" width="198" height="138" rx="10" className="fill-background stroke-border" />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <rect x="14" y={26 + row * 34} width="172" height="20" rx="6" className="fill-card stroke-border" />
          {bars.slice(row === 1 ? 1 : 0, row === 2 ? 3 : 4).map(([x, w], i) => (
            <rect key={i} x={x + row * 4} y={29 + row * 34} width={w - 4} height="14" rx="4" className={(i + row) % 3 === 0 ? "fill-primary" : "fill-input"} />
          ))}
        </g>
      ))}
      <path d="M118 14v114" className="stroke-foreground" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="118" cy="14" r="4" className="fill-foreground" />
    </svg>
  )
}

const steps = [
  { title: "Patients book online", body: "They pick a free slot from your own diary, at any hour, without ringing the desk.", Art: BookingArt },
  { title: "A reminder goes out", body: "A text the day before. One tap confirms the visit, or gives the slot back.", Art: ReminderArt },
  { title: "The waiting list fills the gap", body: "When a slot comes free, the next person waiting is offered it straight away.", Art: WaitingArt },
  { title: "The day runs to time", body: "The front desk sees who is due, who has arrived and who is running late.", Art: DayArt },
]

const short = ["Book online", "Remind by text", "Refill the gap", "Run to time"]

// The card on the library page: only the stack, large, scrolled up and down
// by itself since nobody can scroll it there.
function Card(props: StackingCardsProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useFrame(
    box,
    (time) => {
      const el = box.current
      if (!el) return
      const max = el.scrollHeight - el.clientHeight
      el.scrollTop = max * (0.5 - 0.5 * Math.cos((time + 1.6) * 0.62))
    },
    !reduced
  )
  return (
    <div ref={box} className="relative h-[630px] w-full overflow-y-auto [scrollbar-width:none]">
      <div className="mx-auto w-[700px] pt-9">
        <StackingCards {...props} top={36} gap={(props.gap ?? 14) * 1.85} spacing={56} className="pb-[116px]">
          {steps.map(({ Art }, i) => (
            <article
              key={i}
              className="relative grid h-[400px] grid-cols-[1fr_19rem] items-center gap-8 overflow-hidden rounded-[1.75rem] border border-border bg-card p-11 shadow-[0_-18px_70px_-24px_color-mix(in_oklab,var(--primary)_85%,transparent)]"
              style={{ backgroundImage: "radial-gradient(90% 120% at 0% 0%, color-mix(in oklab, var(--primary) 34%, transparent), transparent 62%)" }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-0.5"
                style={{ backgroundImage: "linear-gradient(to right, transparent, var(--ring), transparent)" }}
              />
              <div>
                <p
                  className="text-[5.5rem] leading-none font-pack-display tracking-display"
                  style={{ backgroundImage: "linear-gradient(120deg, var(--ring), color-mix(in oklab, var(--primary) 60%, var(--foreground)))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
                >
                  0{i + 1}
                </p>
                <h3 className="mt-6 text-[3.1rem] leading-[1.02] font-pack-display tracking-display text-balance">{short[i]}</h3>
              </div>
              <Art className="h-auto w-full drop-shadow-[0_18px_40px_color-mix(in_oklab,var(--primary)_55%,transparent)]" />
            </article>
          ))}
        </StackingCards>
      </div>
    </div>
  )
}

export default function Demo({ thumb, ...props }: StackingCardsProps & { thumb?: boolean }) {
  if (thumb) return <Card {...props} />
  return (
    <ScrollBox className="h-[34rem]" label="How Harbor works, in four steps; scroll to stack the cards">
      <div className="mx-auto max-w-3xl px-6 pt-12 pb-16">
        <p className="text-sm text-muted-foreground">How Harbor works</p>
        <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
          Four steps from booking to visit
        </h2>
        <p className="mt-4 text-body text-muted-foreground">Scroll this panel. Each card pins and the next slides over it.</p>

        <StackingCards {...props} as="ol" className="mt-12 pb-16">
          {steps.map(({ title, body, Art }, i) => (
            <article key={title} className="grid items-center gap-5 rounded-card border border-border bg-card p-5 shadow-[0_-14px_50px_-26px_color-mix(in_oklab,var(--primary)_80%,transparent)] sm:grid-cols-[1fr_14rem] sm:gap-8 sm:p-8">
              <div>
                <p className="text-sm text-muted-foreground">Step {i + 1} of 4</p>
                <h3 className="mt-2 font-pack-heading text-title text-balance">{title}</h3>
                <p className="mt-2 max-w-[38ch] text-sm text-muted-foreground sm:text-body">{body}</p>
              </div>
              <Art />
            </article>
          ))}
        </StackingCards>

        <p className="text-body text-muted-foreground">
          Most clinics are taking bookings within a day of signing up.
        </p>
        <a
          href="#trial"
          className="mt-5 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Start a trial
        </a>
      </div>
    </ScrollBox>
  )
}
