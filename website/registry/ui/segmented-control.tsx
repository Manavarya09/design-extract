"use client"

// designlang UI: segmented control.
// Written for the library; no third-party code.
// A single choice from two to five options, drawn as a pill bar. A raised
// indicator slides under the chosen option (it simply jumps for people who
// ask for reduced motion). It follows the WAI-ARIA radio group pattern:
// one tab stop, the arrow keys move the choice, Home and End jump to the ends.

import * as React from "react"

import { cn } from "@/lib/utils"

export type SegmentedOption = {
  value: string
  label: React.ReactNode
  /** An icon before the label. With `iconOnly`, give the option an aria-label. */
  icon?: React.ReactNode
  "aria-label"?: string
  disabled?: boolean
}

const sizes = {
  sm: { track: "h-8 p-0.5", indicator: "inset-y-0.5", item: "px-2.5 text-[0.8125rem]" },
  md: { track: "h-10 p-1", indicator: "inset-y-1", item: "px-3.5 text-sm" },
}

export type SegmentedControlProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  options: SegmentedOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: keyof typeof sizes
  /** Stretch to the container's width, options sharing it equally. */
  fullWidth?: boolean
  /** Hide the labels and show only the icons (each option needs an aria-label). */
  iconOnly?: boolean
  disabled?: boolean
  /** Sends the chosen value with a form under this name. */
  name?: string
}

// Layout effects only run in the browser; on the server, use a plain effect
// so React does not warn.
const useBrowserLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

export function SegmentedControl({
  options,
  value: valueProp,
  defaultValue,
  onValueChange,
  size = "md",
  fullWidth = false,
  iconOnly = false,
  disabled = false,
  name,
  className,
  ...props
}: SegmentedControlProps) {
  const [inner, setInner] = React.useState(
    defaultValue ?? options.find((o) => !o.disabled)?.value
  )
  const value = valueProp ?? inner
  const trackRef = React.useRef<HTMLDivElement>(null)
  const itemRefs = React.useRef<(HTMLButtonElement | null)[]>([])
  // Where the indicator sits, measured after layout. Until then (and in the
  // server's HTML) the chosen option draws its own background instead.
  const [box, setBox] = React.useState<{ x: number; width: number } | null>(null)
  const [animate, setAnimate] = React.useState(false)

  const selectedIndex = options.findIndex((o) => o.value === value)

  const measure = React.useCallback(() => {
    const el = itemRefs.current[selectedIndex]
    if (!el) {
      setBox(null)
      return
    }
    setBox({ x: el.offsetLeft, width: el.offsetWidth })
  }, [selectedIndex])

  useBrowserLayoutEffect(() => {
    measure()
  }, [measure])

  // Re-measure when the bar changes size (fonts loading, the window resizing).
  React.useEffect(() => {
    const track = trackRef.current
    if (!track || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => measure())
    observer.observe(track)
    return () => observer.disconnect()
  }, [measure])

  // The first placement does not slide in from nowhere.
  React.useEffect(() => {
    if (!box || animate) return
    const frame = requestAnimationFrame(() => setAnimate(true))
    return () => cancelAnimationFrame(frame)
  }, [box, animate])

  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    setInner(option.value)
    if (option.value !== value) onValueChange?.(option.value)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const enabled = options
      .map((o, i) => (o.disabled ? -1 : i))
      .filter((i) => i >= 0)
    if (!enabled.length || disabled) return
    const at = enabled.indexOf(selectedIndex)
    let next: number | undefined
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = enabled[(at + 1) % enabled.length]
        break
      case "ArrowLeft":
      case "ArrowUp":
        next = enabled[(at - 1 + enabled.length) % enabled.length]
        break
      case "Home":
        next = enabled[0]
        break
      case "End":
        next = enabled[enabled.length - 1]
        break
      default:
        return
    }
    event.preventDefault()
    choose(next)
    itemRefs.current[next]?.focus()
  }

  // The one tab stop: the chosen option, or the first enabled one.
  const tabStop =
    selectedIndex >= 0 && !options[selectedIndex].disabled
      ? selectedIndex
      : options.findIndex((o) => !o.disabled)

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      data-slot="segmented-control"
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate inline-flex max-w-full items-stretch rounded-button border border-border bg-card",
        sizes[size].track,
        fullWidth && "flex w-full",
        disabled && "opacity-50",
        className
      )}
      {...props}
    >
      {box ? (
        <span
          aria-hidden="true"
          data-slot="segmented-indicator"
          className={cn(
            "pointer-events-none absolute left-0 -z-10 rounded-[max(0.25rem,calc(var(--radius-button)-0.25rem))] border border-border bg-background shadow-sm",
            sizes[size].indicator,
            animate &&
              "transition-[translate,width] duration-300 ease-[cubic-bezier(0.3,1.15,0.5,1)] motion-reduce:transition-none"
          )}
          style={{ translate: `${box.x}px 0`, width: box.width }}
        />
      ) : null}
      {options.map((option, index) => {
        const checked = index === selectedIndex
        const off = disabled || option.disabled
        return (
          <button
            key={option.value}
            ref={(el) => {
              itemRefs.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option["aria-label"]}
            disabled={off}
            tabIndex={index === tabStop ? 0 : -1}
            data-state={checked ? "checked" : "unchecked"}
            onClick={() => choose(index)}
            className={cn(
              "relative inline-flex min-w-0 cursor-pointer items-center justify-center gap-2 rounded-[max(0.25rem,calc(var(--radius-button)-0.25rem))] border border-transparent font-medium whitespace-nowrap text-muted-foreground transition-[color] duration-150 motion-reduce:transition-none",
              "hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring disabled:cursor-not-allowed disabled:hover:text-muted-foreground",
              "data-[state=checked]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
              // Before the indicator is measured, the chosen option paints itself.
              checked && !box && "border-border bg-background shadow-sm",
              // A whole disabled bar dims once, on the bar.
              option.disabled && !disabled && "opacity-50",
              sizes[size].item,
              iconOnly && "aspect-square px-0",
              fullWidth && "flex-1"
            )}
          >
            {option.icon}
            {iconOnly ? null : <span className="truncate">{option.label}</span>}
          </button>
        )
      })}
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}
    </div>
  )
}
