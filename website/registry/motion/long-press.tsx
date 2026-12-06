"use client"

// designlang motion: Long press.
// Written for the library; no third-party code.
// A row that answers a held press. While it is held it swells a little and
// tints, slowly, which says both "I have you" and "keep going"; when the
// swell arrives its menu pops beside it, and the row stays raised for as
// long as the menu is open. Let go early and it settles back, quickly, with
// no menu. CSS only: the swell and tint are transitions, and the hold is
// timed by one more transition, on an empty layer, that runs only while the
// row is held; the menu opens when it ends. So nothing is timed in script,
// slow motion reaches the hold, and a release turns it round from where it
// is. Holding the row again while its menu is open closes it and starts over. The menu arrives with
// @starting-style and the kit's usePresence keeps it in the page while it
// leaves. A hold is never the only way: the Menu key, Shift F10 or a right
// click open the same menu at once, with no swell, and a plain click or
// Enter still does the row's own action. With reduced motion nothing swells:
// the tint alone fades in over the hold, and the menu fades.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type LongPressItem = { id: string; label: string }

export type LongPressProps = Omit<React.ComponentProps<"button">, "ref" | "onSelect"> & {
  /** What the menu offers. */
  items: LongPressItem[]
  onSelect?: (id: string) => void
  /** The menu's name, for screen readers. */
  menuLabel?: string
  /** Milliseconds the row must be held before the menu opens. */
  duration?: number
  /** Milliseconds it takes to settle back when let go early. */
  exitDuration?: number
  /** How large the row swells while held: 1.03 is three percent. */
  scale?: number
  /** Show it held, whatever the pointer is doing. */
  held?: boolean
  /** Whether the menu is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function LongPress({ items, onSelect, menuLabel = "Actions", duration = 400, exitDuration = 150, scale = 1.03, held, open: given, onOpenChange, className, style, children, onClick, ...props }: LongPressProps) {
  const uid = React.useId()
  const [pressed, setPressed] = React.useState(false)
  const [own, setOwn] = React.useState(false)
  const open = given ?? own
  const wrap = React.useRef<HTMLDivElement>(null)
  const row = React.useRef<HTMLButtonElement>(null)
  const menu = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, menu)
  const down = pressed || held === true
  const live = React.useRef({ down, open })
  live.current = { down, open }
  // The click that ends a hold which opened the menu is not a click on the row.
  const spent = React.useRef(false)
  // Where focus goes when the menu has opened: "first" from the keyboard, "menu" from a hold.
  const focus = React.useRef<"first" | "menu" | null>(null)

  const set = (next: boolean, from: "first" | "menu" | null = null) => {
    focus.current = next ? from : null
    if (given === undefined) setOwn(next)
    onOpenChange?.(next)
  }
  const close = (back = false) => {
    set(false)
    if (back) row.current?.focus({ preventScroll: true })
  }

  React.useEffect(() => {
    if (!open || !focus.current) return
    const target = focus.current === "first" ? menu.current?.querySelector<HTMLElement>('[role="menuitem"]') : menu.current
    target?.focus({ preventScroll: true })
    focus.current = null
  }, [open])

  // A press anywhere else closes the menu.
  React.useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node) || row.current?.contains(event.target as Node)) close()
    }
    document.addEventListener("pointerdown", away, true)
    return () => document.removeEventListener("pointerdown", away, true)
  })

  const onMenuKey = (event: React.KeyboardEvent) => {
    const all = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const at = all.indexOf(document.activeElement as HTMLElement)
    let next = -1
    if (event.key === "ArrowDown") next = (at + 1) % all.length
    else if (event.key === "ArrowUp") next = (at - 1 + all.length) % all.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = all.length - 1
    else if (event.key === "Escape") {
      event.preventDefault()
      return close(true)
    } else if (event.key === "Tab") return close()
    if (next < 0) return
    event.preventDefault()
    all[next]?.focus({ preventScroll: true })
  }

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        {...props}
        ref={row}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-describedby={`${uid}-how`}
        data-motion-track=""
        data-pressed={down || open ? "" : undefined}
        data-held={down ? "" : undefined}
        style={{ "--mo-in": `${duration}ms`, "--mo-out": `${exitDuration}ms`, "--mo-scale": scale, ...style } as React.CSSProperties}
        onPointerDown={(event) => {
          // A press on the row while its menu is open only puts the menu away.
          spent.current = open
          if (event.pointerType === "mouse" && event.button !== 0) return
          setPressed(true)
        }}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        onContextMenu={(event) => {
          // A right click, the Menu key, or a touch screen's own long press.
          event.preventDefault()
          if (!open) set(true, event.button === 2 ? "menu" : "first")
        }}
        onKeyDown={(event) => {
          if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return
          event.preventDefault()
          if (!open) set(true, "first")
        }}
        onClick={(event) => {
          if (spent.current) {
            spent.current = false
            return
          }
          onClick?.(event)
        }}
        className={cn(
          "group relative isolate block w-full cursor-pointer touch-manipulation text-left select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          "transition-[scale] duration-(--mo-out) ease-out data-pressed:scale-(--mo-scale) data-pressed:duration-(--mo-in) motion-reduce:scale-100! motion-reduce:transition-none",
          className
        )}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-accent opacity-0 transition-opacity duration-(--mo-out) ease-out group-data-pressed:opacity-100 group-data-pressed:duration-(--mo-in)" />
        {/* The clock: nothing is drawn here. Its transition is the length of the hold. */}
        <span
          aria-hidden="true"
          onTransitionEnd={(event) => {
            if (event.target !== event.currentTarget || !live.current.down || live.current.open) return
            spent.current = pressed
            set(true, pressed ? "menu" : null)
          }}
          className="pointer-events-none absolute size-px opacity-0 transition-opacity duration-0 ease-linear group-data-held:opacity-100 group-data-held:duration-(--mo-in)"
        />
        {children}
      </button>
      <span id={`${uid}-how`} className="sr-only">
        Hold, or press Shift F10, for more actions.
      </span>
      {mounted ? (
        <div
          ref={menu}
          role="menu"
          aria-label={menuLabel}
          tabIndex={-1}
          data-state={state}
          onKeyDown={onMenuKey}
          className={cn(
            "absolute top-full left-3 z-20 mt-1.5 min-w-44 origin-top-left rounded-card border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none",
            "transition-[opacity,scale] duration-150 ease-[cubic-bezier(0,0,0,1)] starting:scale-95 starting:opacity-0 data-[state=closed]:scale-95 data-[state=closed]:opacity-0 data-[state=closed]:duration-100",
            "motion-reduce:scale-100! motion-reduce:transition-opacity"
          )}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                close(true)
                onSelect?.(item.id)
              }}
              className="flex h-9 w-full cursor-pointer items-center rounded-button px-2.5 text-left text-sm whitespace-nowrap outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
