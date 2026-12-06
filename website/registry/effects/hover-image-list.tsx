"use client"

// designlang effects: Hover image list.
// Written for the library; no third-party code.
// A list of titles in very large type, each one a link. Pointing at a row
// brings in a picture that trails the pointer, leans with its speed and
// swaps as you move between rows, while the other rows dim. Keyboard focus,
// and reduced motion, show the picture docked at the side instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type HoverImageItem = {
  title: string
  /** A short note at the end of the row: a discipline, a year. */
  meta?: string
  href?: string
  /** The picture for the row. Left out, one is drawn in the theme's colours. */
  image?: React.ReactNode
}

export type HoverImageListProps = {
  /** The rows, in order. */
  items?: HoverImageItem[]
  /** Width of the picture in pixels. It is a quarter taller than wide, and never wider than 46% of the list. */
  imageSize?: number
  /** Seconds the picture trails the pointer by. 0 sticks to it. */
  lag?: number
  /** Degrees the picture leans when the pointer moves fast. */
  tilt?: number
  /** How one picture gives way to the next. */
  swap?: "clip" | "fade" | "slide"
  /** First colour of the line that lights above the row pointed at. */
  color?: string
  /** Walk through the rows without a pointer, until one arrives. */
  autoplay?: boolean
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}

const DEFAULT_ITEMS: HoverImageItem[] = [
  { title: "Saltmarsh Ferry", meta: "Identity, 2026", href: "#saltmarsh-ferry" },
  { title: "Orchard Radio", meta: "Website, 2025", href: "#orchard-radio" },
  { title: "Field Notes Press", meta: "Editorial, 2025", href: "#field-notes-press" },
  { title: "Lantern Hotel", meta: "Signage, 2024", href: "#lantern-hotel" },
  { title: "Tidewater Bank", meta: "Product, 2024", href: "#tidewater-bank" },
]

const mix = (a: string, share: number, b: string) => `color-mix(in oklab, ${a} ${share}%, ${b})`
const blend = (a: string, share: number, b: string) => `color-mix(in oklch, ${a} ${share}%, ${b})`
const A = "var(--primary)"
const B = "var(--ring)"
const PAGE = "var(--background)"
const INK = "var(--foreground)"

// A picture drawn in the theme's colours, with a little grain: five scenes,
// picked by number.
function Drawn({ kind }: { kind: number }) {
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const scene = ((kind % 5) + 5) % 5
  const u = (name: string) => `url(#${id}-${name})`
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="block size-full" aria-hidden="true">
      <defs>
        <filter id={`${id}-soft`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="30" />
        </filter>
        <filter id={`${id}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0.55 0" />
        </filter>
        <linearGradient id={`${id}-down`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: scene === 2 ? mix(B, 80, PAGE) : mix(A, 80, PAGE) }} />
          <stop offset="0.6" style={{ stopColor: scene === 2 ? blend(B, 60, A) : blend(A, 55, B) }} />
          <stop offset="1" style={{ stopColor: scene === 2 ? mix(A, 70, PAGE) : mix(B, 85, PAGE) }} />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: A }} />
          <stop offset="1" style={{ stopColor: blend(A, 45, B) }} />
        </linearGradient>
        <linearGradient id={`${id}-band2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: B }} />
          <stop offset="1" style={{ stopColor: blend(B, 50, A) }} />
        </linearGradient>
        <radialGradient id={`${id}-ball`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" style={{ stopColor: B }} />
          <stop offset="0.55" style={{ stopColor: blend(B, 40, A) }} />
          <stop offset="1" style={{ stopColor: mix(A, 55, PAGE) }} />
        </radialGradient>
        <radialGradient id={`${id}-room`} cx="0.3" cy="0.25" r="0.9">
          <stop offset="0" style={{ stopColor: mix(A, 62, PAGE) }} />
          <stop offset="1" style={{ stopColor: mix(A, 16, PAGE) }} />
        </radialGradient>
      </defs>

      {scene === 0 ? (
        <>
          <rect width="400" height="500" fill={u("down")} />
          <circle cx="270" cy="190" r="110" style={{ fill: B }} opacity="0.45" filter={u("soft")} />
          <circle cx="270" cy="190" r="56" style={{ fill: B }} />
          <path d="M0 330C80 290 150 300 220 330S340 370 400 320V500H0Z" style={{ fill: mix(A, 72, PAGE) }} />
          <path d="M0 390C100 350 180 400 260 380S360 350 400 380V500H0Z" style={{ fill: mix(A, 46, PAGE) }} />
          <path d="M0 450C120 420 240 470 400 430V500H0Z" style={{ fill: mix(A, 22, PAGE) }} />
        </>
      ) : scene === 1 ? (
        <>
          <rect width="400" height="500" fill={u("room")} />
          <ellipse cx="200" cy="412" rx="130" ry="20" style={{ fill: PAGE }} opacity="0.55" filter={u("soft")} />
          <circle cx="200" cy="250" r="122" fill={u("ball")} />
          <ellipse cx="200" cy="262" rx="186" ry="40" fill="none" style={{ stroke: B }} strokeWidth="3" transform="rotate(-12 200 262)" />
          <circle cx="322" cy="112" r="14" style={{ fill: mix(B, 70, PAGE) }} />
        </>
      ) : scene === 2 ? (
        <>
          <rect width="400" height="500" fill={u("down")} />
          <circle cx="292" cy="150" r="52" style={{ fill: mix(A, 75, PAGE) }} />
          {[30, 150, 270].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 500V${300 - i * 30}a50 50 0 0 1 100 0V500Z`} style={{ fill: mix(A, 82 - i * 12, PAGE) }} />
              <path d={`M${x + 22} 500V${312 - i * 30}a28 28 0 0 1 56 0V500Z`} style={{ fill: mix(A, 30, PAGE) }} />
            </g>
          ))}
          <rect y="462" width="400" height="38" style={{ fill: mix(A, 40, PAGE) }} />
        </>
      ) : scene === 3 ? (
        <>
          <rect width="400" height="500" style={{ fill: mix(A, 30, PAGE) }} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const x = i * 92 - 40
            return <polygon key={i} points={`${x},0 ${x + 92},0 ${x - 48},500 ${x - 140},500`} fill={u(i % 2 ? "band2" : "band")} opacity={i % 2 ? 0.92 : 1} />
          })}
          <circle cx="250" cy="210" r="78" style={{ fill: PAGE }} opacity="0.9" />
          <circle cx="250" cy="210" r="30" style={{ fill: B }} />
        </>
      ) : (
        <>
          <rect width="400" height="500" style={{ fill: mix(A, 24, PAGE) }} />
          <g filter={u("soft")}>
            <circle cx="120" cy="150" r="120" style={{ fill: A }} />
            <circle cx="300" cy="310" r="140" style={{ fill: B }} opacity="0.85" />
            <circle cx="150" cy="420" r="100" style={{ fill: blend(A, 50, B) }} />
          </g>
          {[60, 100, 140, 180].map((r) => (
            <circle key={r} cx="200" cy="250" r={r} fill="none" style={{ stroke: INK }} strokeWidth="1.2" opacity="0.3" />
          ))}
        </>
      )}
      <rect width="400" height="500" filter={u("grain")} opacity="0.4" style={{ mixBlendMode: "overlay" }} />
    </svg>
  )
}

export function HoverImageList({
  items = DEFAULT_ITEMS,
  imageSize = 320,
  lag = 0.14,
  tilt = 10,
  swap = "clip",
  color = "var(--primary)",
  autoplay = false,
  label = "Selected work",
  className,
}: HoverImageListProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const float = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef<(HTMLLIElement | null)[]>([])
  const layers = React.useRef<(HTMLDivElement | null)[]>([])
  const reduced = useReducedMotion()
  const [active, setActive] = React.useState(-1)
  const [shown, setShown] = React.useState(false)

  // What the frame loop reads: where the picture is going, where it is, and
  // who is driving.
  const live = React.useRef({ tx: 0, ty: 0, x: 0, y: 0, lean: 0, grow: 0, shown: false, docked: false, active: -1, away: 10, walk: 0, inside: false })
  const stack = React.useRef(1)
  const before = React.useRef(-1)
  const running = React.useRef<Animation[]>([])

  const show = (index: number, docked: boolean) => {
    const s = live.current
    s.shown = true
    s.docked = docked
    s.active = index
    setActive(index)
    setShown(true)
  }
  const hide = () => {
    live.current.shown = false
    setShown(false)
  }

  // Where the docked picture sits: at the right, level with its row.
  const dock = React.useCallback((index: number) => {
    const el = root.current
    const row = rows.current[index]
    const pic = float.current
    if (!el || !row || !pic) return null
    const box = el.getBoundingClientRect()
    const line = row.getBoundingClientRect()
    const w = pic.offsetWidth
    const h = pic.offsetHeight
    return {
      x: box.width - w / 2 - 8,
      y: clamp(line.top - box.top + line.height / 2, Math.min(h / 2, box.height / 2), Math.max(box.height - h / 2, box.height / 2)),
    }
  }, [])

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return
    const el = root.current
    if (!el) return
    const s = live.current
    s.away = 0
    s.inside = true
    const row = (event.target as Element).closest?.("[data-row]")
    const index = row ? Number(row.getAttribute("data-row")) : s.active
    if (index < 0) return
    const box = el.getBoundingClientRect()
    s.tx = event.clientX - box.left
    s.ty = event.clientY - box.top
    if (index !== s.active || !s.shown || s.docked !== reduced) show(index, reduced)
  }

  // The swap between pictures: the new one arrives on top of the old.
  React.useEffect(() => {
    if (active < 0) return
    const layer = layers.current[active]
    const from = before.current
    before.current = active
    if (!layer) return
    layer.style.zIndex = String((stack.current += 1))
    layer.style.visibility = "visible"
    const inner = layer.firstElementChild as HTMLElement | null
    if (reduced || from < 0 || from === active || !live.current.shown) return
    const down = active > from
    const timing = { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
    if (swap === "fade") {
      running.current.push(layer.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, duration: 420 }))
    } else if (swap === "slide") {
      running.current.push(layer.animate([{ transform: `translateY(${down ? 100 : -100}%)` }, { transform: "translateY(0)" }], timing))
      if (inner) running.current.push(inner.animate([{ transform: `translateY(${down ? -70 : 70}%)` }, { transform: "translateY(0)" }], timing))
    } else {
      running.current.push(layer.animate([{ clipPath: down ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], timing))
      if (inner) running.current.push(inner.animate([{ transform: `scale(1.35) translateY(${down ? 10 : -10}%)` }, { transform: "scale(1)" }], timing))
    }
    running.current = running.current.filter((a) => a.playState === "running")
  }, [active, swap, reduced])

  React.useEffect(
    () => () => {
      for (const animation of running.current) animation.cancel()
    },
    []
  )

  // Without motion the picture is simply placed beside its row.
  React.useLayoutEffect(() => {
    const pic = float.current
    if (!reduced || !pic) return
    const at = shown && active >= 0 ? dock(active) : null
    pic.style.opacity = at ? "1" : "0"
    if (at) pic.style.transform = `translate3d(${at.x - pic.offsetWidth / 2}px,${at.y - pic.offsetHeight / 2}px,0)`
  }, [reduced, shown, active, dock])

  useFrame(
    root,
    (_, delta) => {
      const el = root.current
      const pic = float.current
      if (!el || !pic || delta <= 0) return
      const s = live.current
      const w = pic.offsetWidth
      const h = pic.offsetHeight
      const width = el.clientWidth
      s.away += delta

      // Nobody pointing: walk down the rows and back to the top.
      if (autoplay && !s.inside && s.away > 1.2 && !s.docked && items.length) {
        s.walk += delta
        const index = Math.floor(s.walk / 1.5) % items.length
        const row = rows.current[index]
        if (row) {
          const box = el.getBoundingClientRect()
          const line = row.getBoundingClientRect()
          s.tx = width * (0.56 + 0.2 * Math.sin(s.walk * 1.7))
          s.ty = line.top - box.top + line.height / 2 + 8 * Math.sin(s.walk * 2.3)
        }
        if (index !== s.active || !s.shown) show(index, false)
      }

      if (s.docked && s.active >= 0) {
        const at = dock(s.active)
        if (at) {
          s.tx = at.x
          s.ty = at.y
        }
      }
      const goalX = clamp(s.tx, w / 2 + 4, Math.max(width - w / 2 - 4, w / 2 + 4))
      // Kept inside the list where the list is tall enough to hold it.
      const tall = el.clientHeight
      const goalY = tall > h ? clamp(s.ty, h / 2, tall - h / 2) : tall / 2
      // A picture that was hidden appears where it is wanted, not where it last was.
      if (s.shown && s.grow < 0.02) {
        s.x = goalX
        s.y = goalY
      }
      const ease = lag <= 0 ? 1 : 1 - Math.exp(-delta / lag)
      const lastX = s.x
      s.x += (goalX - s.x) * ease
      s.y += (goalY - s.y) * ease
      const speed = (s.x - lastX) / delta
      s.lean += (clamp(speed / 900, -1, 1) * tilt - s.lean) * (1 - Math.exp(-delta / 0.12))
      s.grow += ((s.shown ? 1 : 0) - s.grow) * (1 - Math.exp(-delta / (s.shown ? 0.11 : 0.07)))
      pic.style.opacity = s.grow.toFixed(3)
      pic.style.transform = `translate3d(${(s.x - w / 2).toFixed(1)}px,${(s.y - h / 2).toFixed(1)}px,0) rotate(${s.lean.toFixed(2)}deg) skewX(${(-s.lean * 0.35).toFixed(2)}deg) scale(${(0.72 + 0.28 * s.grow).toFixed(3)})`
    },
    !reduced
  )

  const lit = shown && active >= 0

  return (
    <div
      ref={root}
      className={cn("@container relative", className)}
      onPointerMove={onMove}
      onPointerLeave={() => {
        live.current.inside = false
        live.current.away = 0
        if (!live.current.docked || reduced) hide()
      }}
    >
      <div
        ref={float}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-0 aspect-[4/5] overflow-hidden rounded-card opacity-0 will-change-transform"
        style={{
          width: `min(${imageSize}px, 46cqw)`,
          boxShadow: `0 30px 80px -20px color-mix(in oklab, ${color} 55%, transparent), 0 0 0 1px color-mix(in oklab, var(--foreground) 12%, transparent)`,
        }}
      >
        {items.map((item, i) => (
          <div
            key={i}
            ref={(el) => {
              layers.current[i] = el
            }}
            className="invisible absolute inset-0 overflow-hidden"
          >
            <div className="size-full [&>*]:size-full [&>img]:object-cover">{item.image ?? <Drawn kind={i} />}</div>
          </div>
        ))}
      </div>

      <ul aria-label={label} className="relative z-10 text-[clamp(1.6rem,8.4cqw,5.5rem)]">
        {items.map((item, i) => {
          const on = lit && active === i
          return (
            <li
              key={i}
              data-row={i}
              ref={(el) => {
                rows.current[i] = el
              }}
              className="relative border-t border-border last:border-b"
            >
              <span aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 origin-left transition-[scale] duration-500 ease-out motion-reduce:transition-none" style={{ scale: on ? "1 1" : "0 1", backgroundImage: `linear-gradient(90deg, ${color}, var(--ring))` }} />
              <a
                href={item.href || "#"}
                onFocus={(event) => {
                  if (event.currentTarget.matches(":focus-visible")) show(i, true)
                }}
                onBlur={() => {
                  if (live.current.docked) hide()
                }}
                className="flex items-baseline gap-[0.35em] py-[0.3em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="hidden w-[2.4em] shrink-0 text-sm text-muted-foreground tabular-nums @lg:block">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 font-pack-display leading-[1.02] tracking-display text-balance transition-[translate,opacity] duration-500 ease-out motion-reduce:transition-none" style={{ translate: on ? "0.35em 0" : "0 0", opacity: lit && !on ? 0.28 : 1 }}>
                  {item.title}
                </span>
                {item.meta ? (
                  <span className="ml-auto hidden shrink-0 pl-4 text-sm text-muted-foreground transition-opacity duration-500 motion-reduce:transition-none @lg:block" style={{ opacity: lit && !on ? 0.4 : 1 }}>
                    {item.meta}
                  </span>
                ) : null}
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
