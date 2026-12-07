"use client"

// designlang UI: switch.
// Built on Radix Switch (MIT); styling and composition written for the library.
// An on/off control in two sizes. The thumb stretches while it is pressed and
// settles with a small overshoot when it lands; the track fills with the
// theme's accent when on. With a label it becomes a row (switch, label and a
// description), and the hit area reaches past the drawn track.

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// The track's inner width minus the thumb gives the travel; pressing widens
// the thumb by 4px, so the checked travel shrinks by the same amount.
const tracks = {
  sm: "h-5 w-8",
  md: "h-6 w-10",
}
const thumbs = {
  sm: "size-3.5 group-active/switch:w-[1.125rem] data-[state=checked]:translate-x-3 group-active/switch:data-[state=checked]:translate-x-2",
  md: "size-[1.125rem] group-active/switch:w-[1.375rem] data-[state=checked]:translate-x-4 group-active/switch:data-[state=checked]:translate-x-3",
}

export type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: keyof typeof tracks
  /** With a label the switch renders as a row: switch, label, description. */
  label?: React.ReactNode
  description?: React.ReactNode
  /** Which side of the label the switch sits on. */
  side?: "start" | "end"
  /** Classes for the row (only used with a label). */
  rowClassName?: string
}

export function Switch({
  size = "md",
  label,
  description,
  side = "start",
  rowClassName,
  className,
  id: idProp,
  ...props
}: SwitchProps) {
  const auto = React.useId()
  const id = idProp ?? `${auto}-switch`
  const descriptionId = `${auto}-description`

  const control = (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      id={id}
      aria-describedby={label && description ? descriptionId : props["aria-describedby"]}
      className={cn(
        focusRing,
        "group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full border border-input bg-input p-0.5 transition-[background-color,border-color] duration-200 motion-reduce:transition-none",
        // A larger invisible hit area than the drawn track.
        "before:absolute before:-inset-x-1.5 before:-inset-y-2.5 before:content-['']",
        "disabled:cursor-not-allowed data-[state=checked]:border-primary data-[state=checked]:bg-primary",
        // In a row the whole row dims; alone, the switch does.
        label ? "mt-px" : "disabled:opacity-50",
        tracks[size],
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "pointer-events-none block rounded-full bg-background shadow-sm transition-[translate,width,background-color] duration-200 ease-[cubic-bezier(0.3,1.35,0.5,1)] motion-reduce:transition-none data-[state=checked]:bg-primary-foreground",
          thumbs[size]
        )}
      />
    </SwitchPrimitive.Root>
  )

  if (!label) return control

  return (
    <div
      data-slot="switch-row"
      data-disabled={props.disabled || undefined}
      className={cn(
        "flex items-start gap-3 data-[disabled]:opacity-60",
        side === "end" && "flex-row-reverse justify-between",
        rowClassName
      )}
    >
      {control}
      <div className="grid min-w-0 gap-0.5">
        <label
          htmlFor={id}
          className={cn(
            "cursor-pointer font-medium text-foreground",
            size === "sm" ? "text-[0.8125rem]" : "text-sm",
            props.disabled && "cursor-not-allowed"
          )}
        >
          {label}
        </label>
        {description ? (
          <p
            id={descriptionId}
            className={cn(
              "text-muted-foreground",
              size === "sm" ? "text-[0.8125rem]" : "text-sm"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
    </div>
  )
}
