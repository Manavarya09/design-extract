import * as React from "react"

import { useFrame, useReducedMotion } from "../lib/fx"
import { MagneticPull, type MagneticPullProps } from "../magnetic-pull"

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const glow = "shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_60%,var(--foreground)),0_14px_44px_-10px_color-mix(in_oklab,var(--primary)_85%,transparent)]"

// A drawn pointer that circles the buttons while no real pointer is about, so
// the pull is seen without anyone moving anything. It steps aside the moment
// a real pointer moves, and never runs with reduced motion.
function useDrawnPointer(
  root: React.RefObject<HTMLElement | null>,
  zone: React.RefObject<HTMLElement | null>,
  arrow: React.RefObject<HTMLElement | null>,
  padX: number,
  padY: number
) {
  const reduced = useReducedMotion()
  const mine = React.useRef(new WeakSet<Event>())
  const realUntil = React.useRef(0)
  React.useEffect(() => {
    const seen = (event: Event) => {
      if (!mine.current.has(event)) realUntil.current = performance.now() + 2500
    }
    window.addEventListener("pointermove", seen, true)
    return () => window.removeEventListener("pointermove", seen, true)
  }, [])
  useFrame(
    root,
    (time) => {
      const a = arrow.current
      const z = zone.current?.getBoundingClientRect()
      const r = root.current?.getBoundingClientRect()
      if (!a || !z || !r) return
      const real = performance.now() < realUntil.current
      a.style.opacity = real ? "0" : "1"
      if (real) return
      const x = z.left + z.width / 2 + (z.width / 2 + padX) * Math.sin(time * 0.9)
      const y = z.top + z.height / 2 + (z.height / 2 + padY) * Math.sin(time * 1.37 + 0.6)
      a.style.transform = `translate3d(${(x - r.left).toFixed(1)}px, ${(y - r.top).toFixed(1)}px, 0)`
      const event = new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType: "mouse", bubbles: true })
      mine.current.add(event)
      window.dispatchEvent(event)
    },
    !reduced
  )
}

function Arrow({ innerRef, big }: { innerRef: React.RefObject<HTMLSpanElement | null>; big?: boolean }) {
  return (
    <span ref={innerRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-10 opacity-0 transition-opacity duration-300 motion-reduce:transition-none">
      <svg viewBox="0 0 24 24" className={big ? "size-14" : "size-7"} style={{ fill: "var(--foreground)", stroke: "var(--background)", filter: "drop-shadow(0 4px 10px color-mix(in oklab, var(--background) 70%, transparent))" }} strokeWidth="1.4" strokeLinejoin="round">
        <path d="M4 2.5l15.5 9.2-6.9 1.6-3.4 6.4z" />
      </svg>
    </span>
  )
}

export default function Demo({ thumb, ...props }: MagneticPullProps & { thumb?: boolean }) {
  const root = React.useRef<HTMLDivElement>(null)
  const zone = React.useRef<HTMLDivElement>(null)
  const arrow = React.useRef<HTMLSpanElement>(null)
  useDrawnPointer(root, zone, arrow, thumb ? 110 : 20, thumb ? 90 : 45)
  // The card is shown at half size, so the pull is drawn twice as large there.
  const reach = (props.reach ?? 60) * 2
  const strength = Math.min(1, (props.strength ?? 0.35) * 1.7)

  if (thumb) {
    return (
      <div ref={root} className="relative grid h-[630px] place-items-center overflow-hidden bg-[radial-gradient(60%_55%_at_50%_50%,color-mix(in_oklab,var(--primary)_26%,transparent),transparent)]">
        <div ref={zone} className="relative">
          <span aria-hidden="true" className="absolute rounded-[calc(var(--radius)+4rem)] border-2 border-dashed border-input" style={{ inset: -reach }} />
          <MagneticPull {...props} reach={reach} strength={strength}>
            <button type="button" tabIndex={-1} className={`inline-flex h-32 items-center rounded-button bg-primary pl-14 pr-8 text-[2.75rem] font-pack-heading text-primary-foreground ${glow}`}>
              <span data-pull-inner className="inline-flex items-center gap-8">
                Book a visit
                <span className="grid size-18 place-items-center rounded-full bg-ring text-background">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 8h10M9 4l4 4-4 4" />
                  </svg>
                </span>
              </span>
            </button>
          </MagneticPull>
        </div>
        <Arrow innerRef={arrow} big />
      </div>
    )
  }

  return (
    <div ref={root} className="relative grid place-items-center overflow-hidden px-6 py-16 text-center">
      <div className="max-w-xl">
        <p className="text-sm text-muted-foreground">Harbor for clinics</p>
        <h2 className="mt-3 text-title font-pack-heading text-balance">The next free slot is Thursday at 10:30</h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-body text-muted-foreground">
          Bring the pointer close to a button. It leans toward you, then springs back.
        </p>
        <div ref={zone} className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-6">
          <MagneticPull {...props}>
            <button type="button" className={`inline-flex h-12 items-center rounded-button bg-primary px-6 text-sm font-medium text-primary-foreground ${glow} ${ring}`}>
              <span data-pull-inner className="inline-flex items-center gap-2">
                Book this slot
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </span>
            </button>
          </MagneticPull>
          <MagneticPull {...props}>
            <button type="button" className={`inline-flex h-12 items-center rounded-button border border-input bg-card px-6 text-sm font-medium text-foreground ${ring}`}>
              <span data-pull-inner className="inline-block">See the week</span>
            </button>
          </MagneticPull>
          <MagneticPull {...props}>
            <button type="button" aria-label="Add to the waiting list" className={`grid size-12 place-items-center rounded-full border border-input bg-card text-foreground ${ring}`}>
              <svg data-pull-inner aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" />
                <path d="M3 8.5h14M7 2.5v3M13 2.5v3M10 10.8v4M8 12.8h4" />
              </svg>
            </button>
          </MagneticPull>
        </div>
      </div>
      <Arrow innerRef={arrow} />
    </div>
  )
}
