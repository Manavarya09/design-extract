"use client"

// designlang motion: Slider thumb.
// Written for the library; no third-party code.
// A slider whose thumb grows on a spring when it is grabbed and shows its
// value in a bubble that fades in and rises a few pixels. The value itself is
// never eased: the thumb, the fill and the number are where the pointer is on
// the same frame, because anything a hand is moving must not lag behind it.
// Underneath is the browser's own range input, unseen but doing the work, so
// the arrow keys, Home, End and screen readers behave as they always do. The
// thumb and fill are placed with translate and scale only. With reduced
// motion the thumb is its grabbed size at once and the bubble does not rise.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useSpring } from "./lib/motion"

export type MotionSliderProps = Omit<React.ComponentProps<"input">, "type" | "value" | "defaultValue" | "min" | "max" | "step"> & {
  /** The value, when you hold the state yourself. */
  value?: number
  /** The value at the start, when you do not. */
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** What the bubble and screen readers say for a value. */
  format?: (value: number) => string
  /** The thumb spring's stiffness. */
  stiffness?: number
  /** The thumb spring's damping. */
  damping?: number
  /** The thumb's size while it is held, where 1 is its resting size. */
  scale?: number
  /** Milliseconds the bubble takes to appear and to go. */
  duration?: number
  /** Pixels the bubble rises as it appears. */
  distance?: number
  /** Shows the grabbed look without a pointer, for demonstrations. */
  pressed?: boolean
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function MotionSlider({
  value,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  format = String,
  stiffness = 1400,
  damping = 67.3,
  scale = 1.2,
  duration = 100,
  distance = 4,
  pressed = false,
  className,
  style,
  onChange,
  ...props
}: MotionSliderProps) {
  const [own, setOwn] = React.useState(defaultValue ?? min)
  const now = Math.min(Math.max(value ?? own, min), max)
  const part = max > min ? (now - min) / (max - min) : 0
  const [down, setDown] = React.useState(false)
  const [keyboard, setKeyboard] = React.useState(false)
  const held = down || pressed
  const thumb = React.useRef<HTMLSpanElement>(null)

  const paint = React.useCallback(([s]: number[]) => {
    if (thumb.current) thumb.current.style.scale = s.toFixed(4)
  }, [])
  const spring = useSpring([1], { stiffness, damping }, paint, { name: "grab" })
  const mounted = React.useRef(false)
  useIsoEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    spring.to([held ? scale : 1])
  }, [held, scale, spring])

  // A drag can end anywhere on the page.
  React.useEffect(() => {
    if (!down) return
    const up = () => setDown(false)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    return () => {
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
  }, [down])

  return (
    <div
      style={{ "--part": String(part), "--show": `${duration}ms`, "--rise": `${distance}px`, ...style } as React.CSSProperties}
      className={cn("@container relative h-7 touch-none", className)}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-input">
        <span className="block h-full origin-left scale-x-(--part) bg-primary" />
      </span>
      {/* The real control: unseen, on top, and the size of the whole slider. Its edge colour is the track's. */}
      <input
        {...props}
        type="range"
        min={min}
        max={max}
        step={step}
        value={now}
        aria-valuetext={format(now)}
        onChange={(event) => {
          onChange?.(event)
          const next = Number(event.target.value)
          if (value === undefined) setOwn(next)
          onValueChange?.(next)
        }}
        onPointerDown={() => setDown(true)}
        onFocus={(event) => setKeyboard(event.target.matches(":focus-visible"))}
        onBlur={() => {
          setKeyboard(false)
          setDown(false)
        }}
        className="absolute inset-0 m-0 size-full cursor-grab appearance-none border-0 border-input bg-transparent opacity-0 active:cursor-grabbing [&::-moz-range-thumb]:size-5 [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none"
      />
      {/* A point that travels the slider's width less the thumb's, so the thumb is under the pointer. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-2.5 w-0 translate-x-[calc(var(--part)*(100cqw-1.25rem))]">
        <span className="absolute top-1/2 left-0 size-0">
          <span
            ref={thumb}
            data-motion-track=""
            className={cn("absolute -top-2.5 -left-2.5 size-5 rounded-full border-2 border-background bg-primary", keyboard && "outline-2 outline-offset-2 outline-ring")}
          />
          <span
            data-show={held || keyboard}
            className={cn(
              "absolute bottom-5 left-0 -translate-x-1/2 rounded-[min(var(--radius-button),0.375rem)] bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background tabular-nums",
              "translate-y-(--rise) opacity-0 transition-[opacity,translate] duration-(--show) ease-out motion-reduce:translate-y-0 motion-reduce:transition-[opacity]",
              "data-[show=true]:translate-y-0 data-[show=true]:opacity-100"
            )}
          >
            {format(now)}
          </span>
        </span>
      </span>
    </div>
  )
}
