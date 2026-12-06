"use client"

// designlang motion: Dropdown menu.
// Written for the library; no third-party code.
// A menu that opens from the side it is attached to: it slides a few pixels
// away from its button and fades in, and leaves the same way in less time.
// Two CSS transitions (translate and opacity); @starting-style gives the
// entrance and the kit's usePresence keeps the menu in the page until the
// exit has played, so it can be turned round mid-flight. With reduced motion
// it fades and does not slide. It is a real menu: arrow keys, Home and End,
// a letter jumps to the next item that starts with it, Escape closes. It is
// placed with plain CSS beside its button (no collision handling).

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence, useReducedMotion } from "./lib/motion"

export type DropdownMenuItem = {
  id: string
  label: string
  /** Draws a line above this item. */
  separated?: boolean
  disabled?: boolean
}

export type DropdownMenuProps = {
  /** What the button shows. */
  label: React.ReactNode
  /** The button's name for screen readers, when the label is only an icon. */
  ariaLabel?: string
  items: DropdownMenuItem[]
  onSelect?: (id: string) => void
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Which side of the button the menu sits on. It slides away from that side. */
  side?: "bottom" | "top"
  /** Which edge of the button the menu lines up with. */
  align?: "start" | "end"
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels it slides. 4 to 8 reads as "from the button"; more reads as a drop. */
  distance?: number
  /** Classes for the button. */
  buttonClassName?: string
  className?: string
}

const PLACE = {
  "bottom-start": "top-full left-0 mt-1.5",
  "bottom-end": "top-full right-0 mt-1.5",
  "top-start": "bottom-full left-0 mb-1.5",
  "top-end": "bottom-full right-0 mb-1.5",
}

export function DropdownMenu({
  label,
  ariaLabel,
  items,
  onSelect,
  open: held,
  onOpenChange,
  side = "bottom",
  align = "start",
  duration = 150,
  exitDuration = 100,
  easing = "cubic-bezier(0, 0, 0, 1)",
  distance = 6,
  buttonClassName,
  className,
}: DropdownMenuProps) {
  const id = React.useId()
  const reduced = useReducedMotion()
  const [own, setOwn] = React.useState(false)
  const open = held ?? own
  const root = React.useRef<HTMLDivElement>(null)
  const button = React.useRef<HTMLButtonElement>(null)
  const menu = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, menu)
  // Where focus goes once the menu is in the page: set when a person opens it.
  const land = React.useRef<"first" | "last" | "menu" | null>(null)

  const set = React.useCallback(
    (next: boolean) => {
      if (held === undefined) setOwn(next)
      onOpenChange?.(next)
    },
    [held, onOpenChange]
  )

  const options = () => [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])') || [])]

  React.useEffect(() => {
    const el = menu.current
    if (open) {
      const where = land.current
      land.current = null
      if (!where || !el) return
      const list = options()
      const target = where === "first" ? list[0] : where === "last" ? list[list.length - 1] : el
      ;(target || el).focus({ preventScroll: true })
    } else if (el && el.contains(document.activeElement)) {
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

  const onMenuKey = (event: React.KeyboardEvent) => {
    const list = options()
    const at = list.indexOf(document.activeElement as HTMLElement)
    let next: HTMLElement | undefined
    if (event.key === "ArrowDown") next = list[(at + 1) % list.length]
    else if (event.key === "ArrowUp") next = list[(at - 1 + list.length) % list.length] || list[list.length - 1]
    else if (event.key === "Home") next = list[0]
    else if (event.key === "End") next = list[list.length - 1]
    else if (event.key === "Tab") {
      // Tab leaves the menu: close it and let focus carry on from the button.
      button.current?.focus({ preventScroll: true })
      set(false)
      return
    } else if (event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const letter = event.key.toLowerCase()
      const after = [...list.slice(at + 1), ...list.slice(0, at + 1)]
      next = after.find((el) => el.textContent?.trim().toLowerCase().startsWith(letter))
    }
    if (!next) return
    event.preventDefault()
    next.focus({ preventScroll: true })
  }

  const choose = (item: DropdownMenuItem) => {
    if (item.disabled) return
    button.current?.focus({ preventScroll: true })
    set(false)
    onSelect?.(item.id)
  }

  // It starts nearer the button: above its place when it hangs below, below when it sits above.
  const shift = reduced ? 0 : side === "bottom" ? -distance : distance

  return (
    <div ref={root} className="relative inline-block">
      <button
        ref={button}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={mounted ? `${id}-menu` : undefined}
        // detail is 0 when the click came from the keyboard: then the first item takes focus.
        onClick={(event) => {
          land.current = open ? null : event.detail === 0 ? "first" : "menu"
          set(!open)
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
          event.preventDefault()
          if (open) {
            const list = options()
            ;(event.key === "ArrowDown" ? list[0] : list[list.length - 1])?.focus({ preventScroll: true })
            return
          }
          land.current = event.key === "ArrowDown" ? "first" : "last"
          set(true)
        }}
        className={cn(
          "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          buttonClassName
        )}
      >
        {label}
      </button>
      {mounted ? (
        <div
          ref={menu}
          id={`${id}-menu`}
          role="menu"
          aria-label={ariaLabel}
          tabIndex={-1}
          inert={!open}
          data-state={state}
          data-side={side}
          data-motion-track=""
          onKeyDown={onMenuKey}
          style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--shift": `${shift}px` } as React.CSSProperties}
          className={cn(
            "absolute z-20 w-52 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none",
            PLACE[`${side}-${align}`],
            // Open: where it rests, and how long arriving takes.
            "[translate:0_0] opacity-100 transition-[opacity,translate] duration-(--in) ease-(--ease)",
            // Where it arrives from: a few pixels nearer the button.
            "starting:[translate:0_var(--shift)] starting:opacity-0",
            // Closed: back toward the button, in less time.
            "data-[state=closed]:pointer-events-none data-[state=closed]:[translate:0_var(--shift)] data-[state=closed]:opacity-0 data-[state=closed]:duration-(--out)",
            className
          )}
        >
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {item.separated ? <div role="separator" className="mx-1 my-1.5 h-px bg-border" /> : null}
              <div
                role="menuitem"
                tabIndex={-1}
                aria-disabled={item.disabled || undefined}
                onClick={() => choose(item)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return
                  event.preventDefault()
                  choose(item)
                }}
                // The pointer and the keyboard share one highlight: the focused item.
                onPointerMove={(event) => {
                  if (!item.disabled && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true })
                }}
                className="flex h-9 cursor-pointer items-center rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] px-2.5 text-sm select-none focus:bg-foreground/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-50"
              >
                {item.label}
              </div>
            </React.Fragment>
          ))}
        </div>
      ) : null}
    </div>
  )
}
