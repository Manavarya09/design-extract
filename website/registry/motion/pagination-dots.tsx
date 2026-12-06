"use client"

// designlang motion: Pagination dots.
// Written for the library; no third-party code.
// Page dots whose marker, a short pill, stretches toward the next page and
// then draws its tail in behind it. The pill's two edges ride two springs:
// the edge in front is the stiffer, so it leaves first and arrives first, and
// the softer one behind it catches up. The dot it lands on slides under it to
// make room. Change page again mid-move and both edges turn from where they
// are. The pill is one layer cut to shape with clip-path and the dots move
// with translate, so the row never changes size. With reduced motion the pill
// and the dots are in their new places at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type PageDotsProps = {
  /** How many pages there are. */
  count: number
  /** The current page, counted from 0. */
  value: number
  onValueChange?: (page: number) => void
  /** Stiffness of the spring on the pill's leading edge. */
  stiffness?: number
  /** Damping of the spring on the pill's leading edge. */
  damping?: number
  /** How stiff the trailing edge is, as a share of the leading one. 1 does not stretch; lower stretches further. */
  trail?: number
  /** The name of the group for screen readers. */
  label?: string
  /** What each dot is called. */
  itemLabel?: (page: number, count: number) => string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// Dots are 6 across and 12 apart; the pill is 18 long, so the dots after it sit 12 further on.
const DOT = 6
const PITCH = 12
const PILL = 18

export function PageDots({ count, value, onValueChange, stiffness = 1400, damping = 67.3, trail = 0.4, label = "Pages", itemLabel = (page, of) => `Page ${page + 1} of ${of}`, className }: PageDotsProps) {
  const page = Math.min(Math.max(value, 0), Math.max(count - 1, 0))
  const pill = React.useRef<HTMLSpanElement>(null)
  const width = (count - 1) * PITCH + PILL

  // Which way the last change went decides which edge leads.
  const [travel, setTravel] = React.useState({ page, forward: true })
  if (travel.page !== page) setTravel({ page, forward: page > travel.page })
  const forward = travel.page !== page ? page > travel.page : travel.forward
  const lead = { stiffness, damping }
  const share = Math.min(Math.max(trail, 0.05), 1)
  const tail = { stiffness: stiffness * share, damping: damping * Math.sqrt(share) }

  const first = React.useRef(page * PITCH)
  const edges = React.useRef([first.current, first.current + PILL])
  const paint = React.useCallback(() => {
    const [l, r] = edges.current
    if (pill.current) pill.current.style.clipPath = `inset(0 calc(100% - ${r.toFixed(2)}px) 0 ${l.toFixed(2)}px round ${DOT / 2}px)`
  }, [])
  const left = useSpring([edges.current[0]], forward ? tail : lead, ([v]) => { edges.current[0] = v; paint() }, { name: forward ? "tail" : "move" })
  const right = useSpring([edges.current[1]], forward ? lead : tail, ([v]) => { edges.current[1] = v; paint() }, { name: forward ? "move" : "tail" })

  const before = React.useRef(page)
  useIsoEffect(() => {
    if (before.current === page) return
    before.current = page
    left.to([page * PITCH])
    right.to([page * PITCH + PILL])
  }, [page, left, right])

  return (
    <div role="group" aria-label={label} className={cn("relative h-1.5 shrink-0", className)} style={{ width }}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={itemLabel(i, count)}
          aria-current={i === page ? "true" : undefined}
          onClick={() => onValueChange?.(i)}
          style={{ left: i * PITCH }}
          className={cn(
            "absolute top-0 size-1.5 cursor-pointer rounded-full bg-foreground/35 transition-[translate] duration-250 ease-out motion-reduce:transition-none",
            // A larger place to press than the dot itself.
            "before:absolute before:-inset-x-[3px] before:-inset-y-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            i > page && "translate-x-3"
          )}
        />
      ))}
      <span
        ref={pill}
        aria-hidden="true"
        data-motion-track=""
        // The same value on every render: after the first paint the springs own it.
        style={{ clipPath: `inset(0 calc(100% - ${first.current + PILL}px) 0 ${first.current}px round ${DOT / 2}px)` }}
        className="pointer-events-none absolute inset-0 bg-foreground"
      />
    </div>
  )
}
