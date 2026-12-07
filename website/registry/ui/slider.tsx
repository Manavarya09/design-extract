"use client"

// designlang UI: slider.
// Built on Radix Slider (MIT); styling and composition written for the library.
// A single value or a range on a track, with an optional label and value
// readout above it and optional marks below (ticks, with or without words).
// The thumb grows a little under the pointer and its hit area reaches past
// the drawn circle.

import * as React from "react"
import { Slider as SliderPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// The thumb's width in px. Radix keeps the thumb inside the track, so a value
// sits at its percentage plus an offset that runs from +half a thumb at the
// start to -half a thumb at the end; marks use the same sum to line up.
const THUMB = 20

export type SliderMark = number | { value: number; label?: React.ReactNode }

export type SliderProps = Omit<
  React.ComponentProps<typeof SliderPrimitive.Root>,
  "children"
> & {
  /** Names the slider; shown above the track. */
  label?: React.ReactNode
  /** Help under the track. */
  hint?: React.ReactNode
  /** How a value is written in the readout and read out by screen readers. */
  formatValue?: (value: number) => string
  /** Show the value (or range) at the end of the label line. On by default with a label. */
  showValue?: boolean
  /** Ticks under the track: values, or values with a word. */
  marks?: SliderMark[]
  /** Names for each thumb of a range, read after the label. */
  thumbLabels?: string[]
  /** Classes for the wrapper around the label, track, marks and hint. */
  wrapperClassName?: string
}

function at(value: number, min: number, max: number) {
  const percent = max === min ? 0 : ((value - min) / (max - min)) * 100
  const offset = (THUMB / 2) * (1 - percent / 50)
  return { percent, left: `calc(${percent}% + ${offset}px)` }
}

export function Slider({
  label,
  hint,
  formatValue = (v) => String(v),
  showValue,
  marks,
  thumbLabels,
  wrapperClassName,
  className,
  min = 0,
  max = 100,
  value: valueProp,
  defaultValue,
  onValueChange,
  disabled,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}: SliderProps) {
  const base = React.useId()
  const labelId = `${base}-label`
  const hintId = `${base}-hint`
  const [inner, setInner] = React.useState<number[]>(defaultValue ?? [min])
  const values = valueProp ?? inner
  const range = values.length > 1
  const names = thumbLabels ?? (range ? ["minimum", "maximum"] : [])
  const readout = values.map(formatValue).join(" – ")
  const withValue = showValue ?? Boolean(label)
  const ticks = (marks ?? []).map((m) => (typeof m === "number" ? { value: m } : m))
  const withWords = ticks.some((t) => t.label !== undefined)

  return (
    <div
      data-slot="slider-field"
      data-disabled={disabled || undefined}
      className={cn("grid min-w-0 gap-3 data-[disabled]:opacity-60", wrapperClassName)}
    >
      {label || withValue ? (
        <div className="flex items-baseline justify-between gap-3">
          {label ? (
            <span id={labelId} className="text-sm font-medium text-foreground">
              {label}
            </span>
          ) : (
            <span />
          )}
          {withValue ? (
            <span
              data-slot="slider-value"
              aria-hidden="true"
              className="text-sm font-medium text-foreground tabular-nums"
            >
              {readout}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-2">
        <SliderPrimitive.Root
          data-slot="slider"
          min={min}
          max={max}
          value={values}
          disabled={disabled}
          onValueChange={(next) => {
            setInner(next)
            onValueChange?.(next)
          }}
          className={cn(
            "relative flex h-5 w-full touch-none items-center select-none data-[disabled]:cursor-not-allowed",
            className
          )}
          {...props}
        >
          <SliderPrimitive.Track
            data-slot="slider-track"
            className="relative h-1.5 grow overflow-hidden rounded-full bg-input"
          >
            <SliderPrimitive.Range
              data-slot="slider-range"
              className="absolute h-full rounded-full bg-primary"
            />
          </SliderPrimitive.Track>
          {values.map((v, i) => (
            <SliderPrimitive.Thumb
              key={i}
              data-slot="slider-thumb"
              // The thumbs are what a screen reader lands on, so they carry the name.
              aria-label={ariaLabel && names[i] ? `${ariaLabel} ${names[i]}` : ariaLabel}
              aria-labelledby={
                [label ? labelId : ariaLabelledby, names[i] && !ariaLabel ? `${base}-thumb-${i}` : null]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              aria-describedby={hint ? hintId : undefined}
              aria-valuetext={formatValue(v)}
              className={cn(
                "relative block size-5 cursor-grab rounded-full border-2 border-primary bg-background shadow-sm transition-[scale,box-shadow] duration-150 motion-reduce:transition-none",
                "before:absolute before:-inset-2.5 before:rounded-full before:content-['']",
                "hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:scale-110 active:cursor-grabbing data-[disabled]:cursor-not-allowed data-[disabled]:hover:scale-100"
              )}
            >
              {names[i] ? (
                <span id={`${base}-thumb-${i}`} className="sr-only">
                  {names[i]}
                </span>
              ) : null}
            </SliderPrimitive.Thumb>
          ))}
        </SliderPrimitive.Root>

        {ticks.length ? (
          <div
            aria-hidden="true"
            data-slot="slider-marks"
            className={cn("relative", withWords ? "h-7" : "h-1.5")}
          >
            {ticks.map((t, i) => {
              const { percent, left } = at(t.value, min, max)
              const inRange = range
                ? t.value >= values[0] && t.value <= values[values.length - 1]
                : t.value <= values[0]
              // A mark sits under the thumb's centre. The end words line up with
              // the track's ends instead of overhanging: half a thumb (0.625rem)
              // in from the edge, with the tick kept under the centre.
              const edge = percent <= 0 ? "start" : percent >= 100 ? "end" : null
              const shift =
                edge === "start"
                  ? "items-start -translate-x-[0.625rem]"
                  : edge === "end"
                    ? "items-end -translate-x-[calc(100%-0.625rem)]"
                    : "items-center -translate-x-1/2"
              return (
                <span
                  key={i}
                  className={cn("absolute top-0 flex flex-col gap-1", shift)}
                  style={{ left }}
                >
                  <span
                    className={cn(
                      "h-1.5 w-px",
                      edge === "start" && "ml-[calc(0.625rem-0.5px)]",
                      edge === "end" && "mr-[calc(0.625rem-0.5px)]",
                      inRange ? "bg-foreground" : "bg-input"
                    )}
                  />
                  {t.label !== undefined ? (
                    <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                      {t.label}
                    </span>
                  ) : null}
                </span>
              )
            })}
          </div>
        ) : null}
      </div>

      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
