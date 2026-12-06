"use client"

// designlang motion: Morphing popover.
// Written for the library; no third-party code.
// A button that grows into the panel it opens, and shrinks back into the
// button. The panel is laid out at full size over the button and cut down to
// the button's box with clip-path; a kit spring opens the cut. Nothing is
// scaled, so the label never stretches and the edge stays one pixel wide,
// and nothing in the layout is animated. The label sits where the button's
// label was, so it reads as one object; the rest of the panel fades in a
// moment after the growth starts and out at once when it shrinks. Close it
// mid-flight and the spring turns round from where it is, at the speed it
// has. With reduced motion the panel is there, or gone, at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence, useSpring } from "./lib/motion"

export type MorphingPopoverProps = {
  /** The button's words. They stay as the panel's heading. */
  label: string
  /** Something small before the label. */
  icon?: React.ReactNode
  children?: React.ReactNode
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Which edge of the button the panel keeps: it grows away from that edge, and down. */
  align?: "start" | "end"
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it stops overshooting. */
  damping?: number
  /** Milliseconds the panel's contents wait before they fade in. */
  contentDelay?: number
  /** Classes for the panel: its width. */
  panelClassName?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
const RADIUS = "var(--button-radius, calc(var(--radius) - 2px))"
const FACE = "flex h-10 items-center gap-2 px-4 text-sm font-medium whitespace-nowrap text-foreground"

export function MorphingPopover({
  label,
  icon,
  children,
  open: held,
  onOpenChange,
  align = "start",
  stiffness = 322,
  damping = 32,
  contentDelay = 100,
  panelClassName,
  className,
}: MorphingPopoverProps) {
  const id = React.useId()
  const [own, setOwn] = React.useState(false)
  const open = held ?? own
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const edge = React.useRef<HTMLDivElement>(null)
  const face = React.useRef<HTMLDivElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  // The panel is in the page while it is open and until it has shrunk back.
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)
  const content = usePresence(open, body)
  const asked = React.useRef(false)
  const live = React.useRef(open)
  live.current = open

  const set = React.useCallback(
    (next: boolean) => {
      if (held === undefined) setOwn(next)
      onOpenChange?.(next)
    },
    [held, onOpenChange]
  )

  // How much of the panel is cut away, in pixels: from the far side, and from the bottom.
  const paint = React.useCallback(
    ([side, bottom]: number[]) => {
      const s = `${Math.max(side, 0).toFixed(2)}px`
      const b = `${Math.max(bottom, 0).toFixed(2)}px`
      const cut = align === "start" ? `0 ${s} ${b} 0` : `0 0 ${b} ${s}`
      if (edge.current) edge.current.style.clipPath = `inset(${cut} round ${RADIUS})`
      if (face.current) face.current.style.clipPath = `inset(${cut} round calc(${RADIUS} - 1px))`
    },
    [align]
  )
  const spring = useSpring([0, 0], { stiffness, damping }, paint, {
    name: "morph",
    onRest: () => {
      if (!live.current) setMounted(false)
    },
  })
  // The cut that leaves exactly the button showing.
  const closed = () => {
    const panel = edge.current
    const el = button.current
    return panel && el ? [panel.offsetWidth - el.offsetWidth, panel.offsetHeight - el.offsetHeight] : [0, 0]
  }

  const fresh = React.useRef(true)
  useIsoEffect(() => {
    if (!mounted) {
      fresh.current = true
      return
    }
    if (open) {
      // Just put in the page: start as the button. Reopened mid-shrink: carry on from there.
      if (fresh.current) spring.jump(closed())
      fresh.current = false
      spring.to([0, 0])
    } else spring.to(closed())
  }, [open, mounted, spring])

  React.useEffect(() => {
    if (open) {
      if (!asked.current) return
      asked.current = false
      const first = body.current?.querySelector<HTMLElement>(FOCUSABLE)
      first?.focus({ preventScroll: true })
    } else if (edge.current?.contains(document.activeElement)) {
      // Closing with focus inside: hand it back to the button.
      button.current?.focus({ preventScroll: true })
    }
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopPropagation()
      set(false)
    }
    const onPress = (event: PointerEvent) => {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) set(false)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPress)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPress)
    }
  }, [open, set])

  return (
    <div ref={root} className={cn("relative inline-block", className)}>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={mounted ? `${id}-panel` : undefined}
        // While the panel covers it, the button is out of the tab order.
        tabIndex={open ? -1 : 0}
        onClick={() => {
          asked.current = !open
          set(!open)
        }}
        className={cn(FACE, "cursor-pointer rounded-button border border-input bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring")}
      >
        {icon}
        {label}
      </button>
      {mounted ? (
        // The edge: a layer in the border's colour, one pixel larger all round than the face.
        <div
          ref={edge}
          id={`${id}-panel`}
          role="dialog"
          aria-labelledby={`${id}-title`}
          inert={!open}
          data-motion-track=""
          className={cn("absolute top-0 z-20 w-72 max-w-[calc(100vw-2rem)] bg-input p-px", align === "start" ? "left-0" : "right-0", !open && "pointer-events-none", panelClassName)}
        >
          <div ref={face} className="bg-background text-foreground">
            {/* The button's face again, in the same place: the object that grew. */}
            <div className={cn(FACE, "h-[calc(2.5rem-2px)] px-[calc(1rem-1px)]", align === "end" && "justify-end")}>
              {icon}
              <span id={`${id}-title`}>{label}</span>
            </div>
            {content.mounted ? (
              <div
                ref={body}
                data-state={content.state}
                style={{ "--wait": `${contentDelay}ms` } as React.CSSProperties}
                className="px-[calc(1rem-1px)] pb-[calc(1rem-1px)] text-sm opacity-100 transition-opacity delay-(--wait) duration-200 ease-out starting:opacity-0 data-[state=closed]:opacity-0 data-[state=closed]:delay-0 data-[state=closed]:duration-75 motion-reduce:transition-none"
              >
                {children}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
