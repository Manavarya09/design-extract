import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { ScrollEntrance, type ScrollEntranceProps } from "../scroll-entrance"

const cards = [
  { title: "Online booking", body: "Patients pick a free slot from your own calendar, day or night." },
  { title: "Reminders", body: "A text goes out the day before. One tap confirms or frees the slot." },
  { title: "Waiting list", body: "When someone cancels, the next person on the list is offered the time." },
]

const week = [
  ["Monday", "38 booked, 2 free"],
  ["Tuesday", "41 booked, full"],
  ["Wednesday", "35 booked, 5 free"],
  ["Thursday", "40 booked, 1 free"],
  ["Friday", "29 booked, 9 free"],
]

const glow = "shadow-[0_24px_70px_-30px_color-mix(in_oklab,var(--primary)_75%,transparent)]"

// The three glyphs on the big cards: a calendar slot, a message, a list.
const glyphs = [
  "M6 9h20M10 4v5m12-5v5M6 6h20v20H6zM12 15h4v4h-4z",
  "M5 7h22v15H14l-6 5v-5H5zM11 13h10m-10 4h6",
  "M6 9h4m4 0h12M6 16h4m4 0h12M6 23h4m4 0h8",
]

// The card on the library page: only the cards, large, arriving again and
// again, since there is nothing to scroll there.
function Card({ style, ...rest }: ScrollEntranceProps) {
  const [round, setRound] = React.useState(0)
  const [leaving, setLeaving] = React.useState(false)
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let out = 0
    const again = window.setInterval(() => {
      setLeaving(true)
      out = window.setTimeout(() => {
        setRound((n) => n + 1)
        setLeaving(false)
      }, 380)
    }, 2600)
    return () => {
      window.clearInterval(again)
      window.clearTimeout(out)
    }
  }, [])
  return (
    <div className="relative grid h-[630px] w-full place-items-center overflow-hidden px-12">
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ backgroundImage: "radial-gradient(50% 50% at 50% 60%, color-mix(in oklab, var(--primary) 30%, transparent), transparent)" }}
      />
      <div className={`relative w-full duration-300 motion-reduce:transition-none transition-opacity ${leaving ? "opacity-0" : "opacity-100"}`}>
        <ScrollEntrance
          key={round}
          {...rest}
          style={style}
          distance={(rest.distance ?? 28) * 3}
          stagger={(rest.stagger ?? 0.09) * 1.8}
          duration={(rest.duration ?? 0.7) * 1.25}
          amount={0}
          className="grid grid-cols-3 gap-6"
        >
          {cards.map((card, i) => (
            <div
              key={card.title}
              className={`relative overflow-hidden rounded-card border border-border bg-card p-7 ${glow}`}
              style={{ marginTop: i === 1 ? 0 : 44, marginBottom: i === 1 ? 44 : 0 }}
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px"
                style={{ backgroundImage: "linear-gradient(to right, transparent, var(--ring), transparent)" }}
              />
              <span
                className="grid size-20 place-items-center rounded-button"
                style={{
                  backgroundImage: i === 1 ? "linear-gradient(135deg, var(--ring), color-mix(in oklab, var(--ring) 55%, var(--primary)))" : "linear-gradient(135deg, var(--primary), color-mix(in oklab, var(--primary) 55%, var(--ring)))",
                  boxShadow: `0 0 44px -6px color-mix(in oklab, var(${i === 1 ? "--ring" : "--primary"}) 80%, transparent)`,
                }}
              >
                <svg viewBox="0 0 32 32" className="size-11 fill-none" style={{ stroke: i === 1 ? "var(--background)" : "var(--primary-foreground)" }} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={glyphs[i]} />
                </svg>
              </span>
              <h3 className="mt-20 text-[3rem] leading-none font-pack-display tracking-display">{["Book", "Remind", "Refill"][i]}</h3>
              <span aria-hidden="true" className="mt-7 block h-2.5 w-full rounded-full bg-border" />
              <span aria-hidden="true" className="mt-3 block h-2.5 w-2/3 rounded-full bg-border" />
            </div>
          ))}
        </ScrollEntrance>
      </div>
    </div>
  )
}

// The control sets the style of the cards; the heading is always wiped open
// and the list always slides, so three styles are on show at once.
export default function Demo({ thumb, style, ...rest }: ScrollEntranceProps & { thumb?: boolean }) {
  if (thumb) return <Card style={style} {...rest} />
  return (
    <ScrollBox className="h-[30rem]" label="A page from Harbor; scroll to bring each part in">
      <div className="mx-auto max-w-4xl overflow-x-clip px-6 py-14">
        <ScrollEntrance {...rest} style="clip" className="max-w-2xl">
          <p className="text-sm text-muted-foreground">Harbor for clinics</p>
          <h2 className="mt-3 text-display font-pack-display tracking-display text-balance">
            A full diary without the phone calls
          </h2>
          <p className="mt-4 max-w-[46ch] text-body text-muted-foreground">
            Scroll this panel. Each part arrives as it comes into view.
          </p>
        </ScrollEntrance>

        <ScrollEntrance {...rest} style={style} className="mt-28 grid gap-4 sm:grid-cols-3">
          {cards.map((card, i) => (
            <div key={card.title} className={`rounded-card border border-border bg-card p-5 ${glow}`}>
              <span className="grid size-8 place-items-center rounded-button bg-primary text-sm font-medium text-primary-foreground">
                {i + 1}
              </span>
              <h3 className="mt-4 font-pack-heading text-title">{card.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{card.body}</p>
            </div>
          ))}
        </ScrollEntrance>

        <div className="mt-28">
          <h3 className="font-pack-heading text-title">This week at the practice</h3>
          <ScrollEntrance {...rest} as="ul" style="slide-right" className="mt-4 border-t border-border">
            {week.map(([day, count]) => (
              <li key={day} className="flex items-baseline justify-between gap-4 border-b border-border py-3 text-sm">
                <span className="font-medium">{day}</span>
                <span className="text-muted-foreground">{count}</span>
              </li>
            ))}
          </ScrollEntrance>
        </div>
      </div>
    </ScrollBox>
  )
}
