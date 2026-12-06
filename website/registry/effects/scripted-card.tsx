"use client"

// Written for this library by the designlang author; no third-party code.
// designlang effects: Scripted card. Reworked from one of our own sites.
// A pinned section where scrolling moves one membership card through a short
// script. It starts beside the opening words, travels to one side while it
// turns a quarter turn, holds upright beside a panel of figures, then turns
// back, returns to the centre and grows while the background goes dark and
// the closing words arrive. Follows whatever scrolls it, a box or the window.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, onThemeChange, readColor, useReducedMotion, type Rgb } from "./lib/fx"

export type ScriptedCardFigure = {
  /** The figure, set large. Keep it to a few characters. */
  value: string
  /** What the figure counts. */
  label: string
  /** One more line under it. */
  note?: string
}

export type ScriptedCardProps = {
  /** The side the card travels to. The opening words sit on this side, the figures on the other. */
  side?: "left" | "right"
  /** How long the script lasts, in heights of the scrolling area. */
  distance?: number
  /** How large the card is at the end. 1 is the size it starts at. */
  grow?: number
  /** The name printed on the drawn card. */
  holder?: string
  /** Colour of the light behind the card at the end. Any CSS colour. */
  glow?: string
  /** The name of the club printed on the drawn card. */
  club?: string
  /** A short line above the opening headline. */
  eyebrow?: string
  /** The opening headline. */
  title?: string
  /** A sentence or two under it. */
  body?: string
  /** The heading over the figures. */
  figuresTitle?: string
  /** The figures the card holds beside. Three read best. */
  figures?: ScriptedCardFigure[]
  /** The closing headline, shown on the dark background. */
  closingTitle?: string
  /** A line under it. */
  closingBody?: string
  /** A link or button under the closing words. */
  action?: React.ReactNode
  /** Your own card, in place of the drawn one. Drawn 20em wide by 12.6em tall. */
  card?: React.ReactNode
  className?: string
}

const DEFAULT_FIGURES: ScriptedCardFigure[] = [
  { value: "6", label: "pools on one card", note: "Indoor and outdoor, open from six in the morning." },
  { value: "2", label: "guest passes a month", note: "Bring a friend. An unused pass carries over once." },
  { value: "0", label: "joining fee", note: "Pay by the month and stop when you like." },
]

const mix = (a: string, share: number, b = "transparent") => `color-mix(in oklab, ${a} ${share}%, ${b})`
const A = "var(--primary)"
const INK = "var(--primary-foreground)"

const part = (value: number, from: number, to: number) => clamp((value - from) / (to - from))
const ease = (u: number) => u * u * (3 - 2 * u)
const light = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

// The drawn card. Every size inside is in em, and 1em is a twentieth of the
// card's width, so it stays in proportion at any size.
function Face({ club, holder }: { club: string; holder: string }) {
  return (
    <div
      aria-hidden="true"
      className="relative size-full overflow-hidden rounded-[1.1em] p-[1.4em]"
      style={{
        color: INK,
        backgroundColor: A,
        backgroundImage: `linear-gradient(118deg, transparent 38%, ${mix(INK, 16)} 50%, transparent 62%), linear-gradient(150deg, ${mix(A, 82, "var(--foreground)")}, ${A} 46%, ${mix(A, 80, "var(--background)")})`,
        boxShadow: `inset 0 0 0 1px ${mix(INK, 22)}`,
      }}
    >
      <span className="absolute -right-[5em] -bottom-[8em] size-[19em] rounded-full opacity-[0.14]" style={{ border: "1.7em solid currentColor" }} />
      <span className="absolute -right-[1em] -bottom-[4em] size-[11em] rounded-full opacity-[0.14]" style={{ border: "1.7em solid currentColor" }} />
      <div className="relative flex items-center justify-between">
        <span className="flex min-w-0 items-center gap-[0.55em]">
          <svg viewBox="0 0 24 24" className="size-[1.7em] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M2 9c3.3-3 6.7 3 10 0s6.7-3 10 0M2 16c3.3-3 6.7 3 10 0s6.7-3 10 0" />
          </svg>
          <span className="truncate text-[1.05em] font-semibold">{club}</span>
        </span>
        <span className="shrink-0 pl-[1em] text-[0.7em] font-medium tracking-[0.18em] uppercase opacity-80">Member</span>
      </div>
      <span
        className="relative mt-[2.1em] block h-[2em] w-[2.7em] rounded-[0.4em]"
        style={{
          backgroundColor: mix(INK, 86, A),
          backgroundImage: `linear-gradient(90deg, transparent 31%, ${mix(A, 70)} 31% 36%, transparent 36% 64%, ${mix(A, 70)} 64% 69%, transparent 69%), linear-gradient(transparent 46%, ${mix(A, 70)} 46% 54%, transparent 54%)`,
        }}
      />
      <div className="absolute inset-x-[1.4em] bottom-[1.3em] flex items-end justify-between gap-[1em]">
        <span className="min-w-0">
          <span className="block truncate text-[1.15em] font-medium">{holder}</span>
          <span className="mt-[0.3em] block text-[0.78em] tracking-[0.12em] tabular-nums opacity-75">No. 0417 2206</span>
        </span>
        <span className="shrink-0 text-right text-[0.7em] leading-[1.35] opacity-75">
          Since
          <br />
          2021
        </span>
      </div>
    </div>
  )
}

export function ScriptedCard({
  side = "left",
  distance = 3,
  grow = 1.5,
  holder = "Mina Okafor",
  glow = "var(--ring)",
  club = "Fernhill Baths",
  eyebrow = "Membership",
  title = "One card for every pool in town.",
  body = "Swim at any of our six pools on the same card. Tap it at the gate and walk in.",
  figuresTitle = "What the card gets you",
  figures = DEFAULT_FIGURES,
  closingTitle = "Pick yours up at any front desk.",
  closingBody = "It takes two minutes and a photo.",
  action,
  card,
  className,
}: ScriptedCardProps) {
  const root = React.useRef<HTMLElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const dir = side === "right" ? 1 : -1
  const picture = card ?? <Face club={club} holder={holder} />
  const name = `Membership card for ${holder}`

  // The ending is set on the darker of the page's two main colours, with the
  // lighter one as its ink, so it goes dark on a light theme and a dark one.
  const [darkPage, setDarkPage] = React.useState(false)
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const read = () => setDarkPage(light(readColor(el, "var(--background)")) < light(readColor(el, "var(--foreground)")))
    read()
    return onThemeChange(read)
  }, [reduced])
  const dark = darkPage ? "var(--background)" : "var(--foreground)"
  const pale = darkPage ? "var(--foreground)" : "var(--background)"

  React.useEffect(() => {
    const el = root.current
    const view = stage.current
    if (!el || !view || reduced) return
    const scroller = scrollParent(el)
    const find = (name: string) => view.querySelector<HTMLElement>(`[data-card-${name}]`)
    const body = find("body")
    const intro = find("intro")
    const panel = find("panel")
    const rows = Array.from(view.querySelectorAll<HTMLElement>("[data-card-row]"))
    const shade = find("shade")
    const halo = find("halo")
    const closing = find("closing")
    let raf = 0
    let tall = 0
    let near = true
    // Sizes are read when the layout changes, never while scrolling.
    let width = 0
    let cardWide = 0
    let cardTall = 0
    const size = () => {
      width = view.clientWidth
      cardWide = body?.offsetWidth || 1
      cardTall = body?.offsetHeight || 1
      queue()
    }
    const update = () => {
      raf = 0
      const height = scroller ? scroller.clientHeight : window.innerHeight
      if (height !== tall) el.style.setProperty("--fx-card-view", `${(tall = height)}px`)
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      const box = el.getBoundingClientRect()
      const progress = clamp((top - box.top) / Math.max(box.height - height, 1))
      // The script ends a little before the pin lets go, so the ending rests a moment.
      const t = clamp(progress / 0.92)
      const wide = width >= 672

      // Where the card stands at the start, beside the figures, and at the end.
      const start = wide ? { x: -dir * 0.22 * width, y: 0, scale: 1 } : { x: 0, y: 0.2 * height, scale: 1.12 }
      const hold = wide ? { x: dir * 0.24 * width, y: 0, scale: 1.14 } : { x: dir * 0.29 * width, y: -0.02 * height, scale: 1.1 }
      const last = {
        x: 0,
        y: -0.16 * height,
        scale: Math.max(1, Math.min(grow, (width * 0.86) / cardWide, (height * 0.46) / cardTall)),
      }
      const out = ease(part(t, 0.08, 0.4))
      const back = ease(part(t, 0.6, 0.8))
      const grown = ease(part(t, 0.64, 0.92))
      if (body) {
        const x = lerp(lerp(start.x, hold.x, out), last.x, back)
        const y = lerp(lerp(start.y, hold.y, out), last.y, back)
        const turn = -dir * 90 * (out - back)
        const scale = lerp(lerp(start.scale, hold.scale, out), last.scale, grown)
        // A flat transform with no layer hint, so the browser redraws the card sharp as it grows.
        body.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`
      }
      if (intro) {
        const gone = ease(part(t, 0.12, 0.3))
        intro.style.opacity = String(1 - gone)
        intro.style.transform = `translate3d(${(dir * 36 * gone).toFixed(1)}px, 0, 0)`
      }
      if (panel) {
        const shown = ease(part(t, 0.32, 0.42)) * (1 - ease(part(t, 0.58, 0.66)))
        panel.style.opacity = String(shown)
        panel.style.transform = `translate3d(${(-dir * 36 * (1 - ease(part(t, 0.32, 0.44)))).toFixed(1)}px, 0, 0)`
      }
      rows.forEach((row, i) => {
        const shown = ease(part(t, 0.36 + i * 0.035, 0.45 + i * 0.035))
        row.style.opacity = String(shown)
        row.style.transform = `translate3d(0, ${((1 - shown) * 18).toFixed(1)}px, 0)`
      })
      if (shade) shade.style.opacity = String(ease(part(t, 0.62, 0.84)))
      if (halo) halo.style.opacity = String(ease(part(t, 0.7, 0.94)))
      if (closing) {
        const shown = ease(part(t, 0.8, 0.96))
        closing.style.opacity = String(shown)
        closing.style.transform = `translate3d(0, ${((1 - shown) * 26).toFixed(1)}px, 0)`
        closing.style.pointerEvents = shown > 0.9 ? "auto" : "none"
      }
    }
    const queue = () => {
      if (near && !raf) raf = requestAnimationFrame(update)
    }
    const target: HTMLElement | Window = scroller || window
    target.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", size)
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(size)
    resize?.observe(view)
    if (scroller) resize?.observe(scroller)
    // Off screen the scroll is not followed at all.
    const watch =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            near = entry.isIntersecting
            queue()
          })
    watch?.observe(el)
    size()
    update()
    // Focus landing on the closing link before it has arrived brings it into view.
    const reveal = () => {
      const edge = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight
      const gap = el.getBoundingClientRect().bottom - edge
      if (gap > 1) (scroller || window).scrollBy(0, gap)
    }
    closing?.addEventListener("focusin", reveal)
    return () => {
      target.removeEventListener("scroll", queue)
      window.removeEventListener("resize", size)
      closing?.removeEventListener("focusin", reveal)
      resize?.disconnect()
      watch?.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [reduced, dir, grow, distance, figures.length])

  const words = (
    <>
      {eyebrow ? <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p> : null}
      <h2 className="mt-3 max-w-[13ch] font-pack-display text-[clamp(1.75rem,5cqw,3.5rem)] leading-[1.04] tracking-display text-balance">{title}</h2>
      {body ? <p className="mt-4 max-w-[36ch] text-body text-muted-foreground">{body}</p> : null}
    </>
  )
  const figure = "w-[2.4ch] shrink-0 font-pack-display text-[clamp(1.75rem,4cqw,2.75rem)] leading-none tracking-display tabular-nums"

  // Reduced motion: nothing pins. The words and the card, the figures, then the ending.
  if (reduced)
    return (
      <section ref={root} className={cn("@container relative", className)}>
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-14">
          <div className="grid items-center gap-10 @2xl:grid-cols-2">
            <div className={dir > 0 ? "@2xl:order-2" : undefined}>{words}</div>
            <div role="img" aria-label={name} className="mx-auto aspect-[1.586] w-full max-w-[24rem]" style={{ containerType: "inline-size" }}>
              <div className="size-full text-[5cqw]">{picture}</div>
            </div>
          </div>
          <div>
            <h3 className="font-pack-heading text-title">{figuresTitle}</h3>
            <ul className="mt-4 grid gap-x-8 @2xl:grid-cols-3">
              {figures.map((item, i) => (
                <li key={i} className="flex items-baseline gap-4 border-t border-border py-4">
                  <span className={figure}>{item.value}</span>
                  <span className="min-w-0">
                    <span className="block font-medium">{item.label}</span>
                    {item.note ? <span className="mt-1 block text-sm text-muted-foreground">{item.note}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-card px-6 py-12 text-center" style={{ backgroundColor: dark, color: pale }}>
            <h3 className="mx-auto max-w-[20ch] font-pack-display text-[clamp(1.6rem,4.4cqw,2.75rem)] leading-[1.08] tracking-display text-balance">{closingTitle}</h3>
            {closingBody ? <p className="mt-3 text-body">{closingBody}</p> : null}
            {action ? <div className="mt-6">{action}</div> : null}
          </div>
        </div>
      </section>
    )

  const edge = dir < 0 ? "@2xl:left-[6%]" : "@2xl:right-[6%]"
  const far = dir < 0 ? "right-[4%] @2xl:right-[6%]" : "left-[4%] @2xl:left-[6%]"

  return (
    <section ref={root} className={cn("relative", className)} style={{ height: `calc(var(--fx-card-view, 100vh) * ${1 + Math.max(distance, 0.5)})` }}>
      <div ref={stage} className="@container sticky top-0 overflow-hidden bg-background" style={{ height: "var(--fx-card-view, 100vh)" }}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(70% 60% at 50% 45%, ${mix(A, 10)}, transparent)` }} />
        <div data-card-shade="" aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 will-change-[opacity]" style={{ backgroundColor: dark }} />
        <div
          data-card-halo=""
          aria-hidden="true"
          className="pointer-events-none absolute top-[35%] left-1/2 -mt-[min(42cqw,22rem)] -ml-[min(42cqw,22rem)] size-[min(84cqw,44rem)] rounded-full opacity-0 will-change-[opacity]"
          style={{ background: `radial-gradient(closest-side, ${mix(glow, 46)}, ${mix(glow, 14)} 55%, transparent)` }}
        />

        <div data-card-intro="" className={cn("absolute inset-x-6 top-[7%] will-change-transform @2xl:inset-x-auto @2xl:top-1/2 @2xl:w-[40%] @2xl:-translate-y-1/2", edge)}>
          {words}
        </div>

        <div data-card-panel="" className={cn("absolute top-1/2 w-[52%] -translate-y-1/2 opacity-0 will-change-transform @2xl:w-[40%]", far)}>
          <h3 className="font-pack-display text-[clamp(1.25rem,3.4cqw,2.25rem)] leading-[1.08] tracking-display text-balance">{figuresTitle}</h3>
          <ul className="mt-4 @2xl:mt-6">
            {figures.map((item, i) => (
              <li key={i} data-card-row="" className="flex flex-col gap-1 border-t border-border py-3 will-change-transform @2xl:flex-row @2xl:items-baseline @2xl:gap-5 @2xl:py-4">
                <span className={figure}>{item.value}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium @2xl:text-base">{item.label}</span>
                  {item.note ? <span className="sr-only mt-1 text-sm text-muted-foreground @2xl:not-sr-only @2xl:block">{item.note}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pointer-events-none absolute top-1/2 left-1/2 w-[clamp(11rem,34cqw,24rem)] -translate-x-1/2 -translate-y-1/2">
          <div
            data-card-body=""
            role="img"
            aria-label={name}
            className="aspect-[1.586] w-full"
            style={{ containerType: "inline-size" }}
          >
            <div className="size-full rounded-[1.1em] text-[5cqw]" style={{ boxShadow: `0 0 4.5rem -1.2rem ${mix(A, 62)}, 0 0.6rem 1.6rem -0.9rem ${mix("var(--foreground)", 50)}` }}>
              {picture}
            </div>
          </div>
        </div>

        <div data-card-closing="" className="absolute inset-x-6 bottom-[5%] text-center opacity-0 will-change-transform" style={{ color: pale, pointerEvents: "none" }}>
          <h3 className="mx-auto max-w-[20ch] font-pack-display text-[clamp(1.5rem,4.2cqw,2.75rem)] leading-[1.08] tracking-display text-balance">{closingTitle}</h3>
          {closingBody ? <p className="mt-2 text-body">{closingBody}</p> : null}
          {action ? <div className="mt-5">{action}</div> : null}
        </div>
      </div>
    </section>
  )
}
