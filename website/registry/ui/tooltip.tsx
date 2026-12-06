"use client"

// designlang UI: tooltip.
// Built on Radix Tooltip (MIT); styling and composition written for the library.
// A small inverted label beside a control. Plain for a name; rich for a title,
// a line of explanation and a shortcut. Four sides, with an arrow.
// `TooltipBubble` is the label alone, as a still picture.

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

type Side = "top" | "right" | "bottom" | "left"

export type TooltipText = {
  /** The label. With nothing else set the tooltip is the plain kind. */
  title: React.ReactNode
  /** A line of explanation. Setting this, or `shortcut`, makes the rich kind. */
  description?: React.ReactNode
  /** Keys shown as caps, one entry per key. A hint only: bind them yourself. */
  shortcut?: string[]
}

const bubble =
  "relative w-max rounded-md bg-foreground text-background shadow-md select-none"

function Text({ title, description, shortcut }: TooltipText) {
  const keys = shortcut?.length ? (
    <span className="flex shrink-0 gap-1">
      {shortcut.map((key) => (
        <kbd
          key={key}
          className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-background/40 px-1 font-sans text-[0.6875rem] font-medium"
        >
          {key}
        </kbd>
      ))}
    </span>
  ) : null
  if (!description) {
    return (
      <span className="flex items-center gap-2.5 px-2.5 py-1.5 text-[0.8125rem] font-medium leading-5">
        {title}
        {keys}
      </span>
    )
  }
  return (
    <span className="grid max-w-64 gap-1 px-3 py-2.5 text-[0.8125rem] leading-snug">
      <span className="flex items-center justify-between gap-4">
        <span className="font-semibold">{title}</span>
        {keys}
      </span>
      <span className="text-pretty">{description}</span>
    </span>
  )
}

/** Wrap the app, or any part of it that has tooltips, once. Sets the delay they share. */
export function TooltipProvider({
  delayDuration = 300,
  skipDelayDuration = 200,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      delayDuration={delayDuration}
      skipDelayDuration={skipDelayDuration}
      {...props}
    />
  )
}

export type TooltipProps = TooltipText & {
  side?: Side
  align?: "start" | "center" | "end"
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
  /** The control the tooltip describes: one element that can take focus. */
  children: React.ReactElement
}

/** Needs a <TooltipProvider> above it. */
export function Tooltip({
  title,
  description,
  shortcut,
  side = "top",
  align = "center",
  open,
  defaultOpen,
  onOpenChange,
  className,
  children,
}: TooltipProps) {
  return (
    <TooltipPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          data-slot="tooltip"
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            bubble,
            "z-50 data-[state=delayed-open]:motion-safe:animate-pack-rise [animation-duration:160ms]",
            className
          )}
        >
          <Text title={title} description={description} shortcut={shortcut} />
          <TooltipPrimitive.Arrow width={12} height={6} className="fill-foreground" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

// Where the arrow sits on a still bubble: on the edge facing the control.
const arrows: Record<Side, string> = {
  top: "left-1/2 top-full -translate-x-1/2 -translate-y-1/2",
  bottom: "bottom-full left-1/2 -translate-x-1/2 translate-y-1/2",
  left: "left-full top-1/2 -translate-x-1/2 -translate-y-1/2",
  right: "right-full top-1/2 translate-x-1/2 -translate-y-1/2",
}

export type TooltipBubbleProps = Omit<React.ComponentProps<"div">, "title"> &
  TooltipText & {
    /** The side of the control the bubble would sit on; the arrow points back at it. */
    side?: Side
  }

/** The label alone, as plain markup: for a picture of the tooltip, not for use as one. */
export function TooltipBubble({
  title,
  description,
  shortcut,
  side = "top",
  className,
  ...props
}: TooltipBubbleProps) {
  return (
    <div data-slot="tooltip-bubble" data-side={side} className={cn(bubble, className)} {...props}>
      <span aria-hidden="true" className={cn("absolute size-2 rotate-45 bg-foreground", arrows[side])} />
      <Text title={title} description={description} shortcut={shortcut} />
    </div>
  )
}
