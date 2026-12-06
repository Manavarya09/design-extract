// designlang UI: kbd.
// Written for the library; no third-party code.
// A key cap for one key and a group that sets several side by side as a
// shortcut. Two sizes, and an inverted tone for use on a dark fill.

import * as React from "react"

import { cn } from "@/lib/utils"

const sizes = {
  sm: "h-5 min-w-5 px-1 text-[0.6875rem]",
  md: "h-6 min-w-6 px-1.5 text-xs",
}

const tones = {
  // On the page or on a card.
  default: "border-input bg-background text-foreground",
  // On an inverted (bg-foreground) surface such as a tooltip.
  inverted: "border-background/40 bg-foreground text-background",
}

export type KbdProps = React.ComponentProps<"kbd"> & {
  size?: keyof typeof sizes
  tone?: keyof typeof tones
  /** The key's spoken name when the cap shows a symbol, e.g. "Command" for ⌘. */
  label?: string
}

export function Kbd({
  size = "md",
  tone = "default",
  label,
  className,
  children,
  ...props
}: KbdProps) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[min(var(--radius-button),0.375rem)] border border-b-2 font-sans font-medium leading-none tabular-nums whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0",
        sizes[size],
        tones[tone],
        className
      )}
      {...props}
    >
      {label ? (
        <>
          <span aria-hidden="true">{children}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        children
      )}
    </kbd>
  )
}

export type KbdGroupProps = React.ComponentProps<"kbd"> & {
  /** Set between keys: "+" for keys held together, "then" for keys in turn. */
  separator?: React.ReactNode
}

export function KbdGroup({
  separator,
  className,
  children,
  ...props
}: KbdGroupProps) {
  const keys = React.Children.toArray(children)
  return (
    <kbd
      data-slot="kbd-group"
      className={cn(
        "inline-flex items-center gap-1 font-sans whitespace-nowrap",
        className
      )}
      {...props}
    >
      {keys.map((key, index) => (
        <React.Fragment key={index}>
          {index > 0 && separator ? (
            <span data-slot="kbd-separator" className="text-xs">
              {separator}
            </span>
          ) : null}
          {key}
        </React.Fragment>
      ))}
    </kbd>
  )
}
