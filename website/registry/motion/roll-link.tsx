"use client"

// designlang motion: Rolling link.
// Written for the library; no third-party code.
// A link whose letters roll: on hover or keyboard focus each letter slides
// up out of a mask while a second copy of it rises into its place from
// below, one letter a moment after the last, so a wave runs along the word.
// Moving away rolls it back the same way. Only translate moves, in CSS
// transitions, so it turns round mid-roll from where each letter is. Screen
// readers get the word once, as plain text. With reduced motion the letters
// stay still and the link is underlined instead.

import * as React from "react"

import { cn } from "@/lib/utils"

export type RollLinkProps = {
  /** The link's text. */
  children: string
  href: string
  /** Milliseconds each letter takes to roll. */
  duration?: number
  /** Milliseconds between one letter setting off and the next. */
  stagger?: number
  /** The curve, as CSS. */
  easing?: string
  className?: string
} & Omit<React.ComponentProps<"a">, "children" | "href">

export function RollLink({ children, href, duration = 600, stagger = 18, easing = "cubic-bezier(0.16, 1, 0.3, 1)", className, ...rest }: RollLinkProps) {
  const letters = [...children]
  return (
    <a
      {...rest}
      href={href}
      style={{ "--in": `${duration}ms`, "--ease": easing, ...rest.style } as React.CSSProperties}
      className={cn("group/roll inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:hover:underline motion-reduce:focus-visible:underline motion-reduce:underline-offset-4", className)}
    >
      <span className="sr-only">{children}</span>
      {/* The mask: one line high, with a little room for descenders. */}
      <span aria-hidden="true" className="-my-[0.1em] inline-flex overflow-hidden py-[0.1em] leading-[1.15]">
        {letters.map((letter, i) => (
          <span
            key={i}
            data-motion-track={i === 0 ? "" : undefined}
            style={{ transitionDelay: `${i * stagger}ms` }}
            className="relative inline-block whitespace-pre transition-[translate] duration-(--in) ease-(--ease) will-change-transform group-hover/roll:-translate-y-[1.35em] group-focus-visible/roll:-translate-y-[1.35em] motion-reduce:transition-none motion-reduce:group-hover/roll:translate-y-0 motion-reduce:group-focus-visible/roll:translate-y-0"
          >
            {letter}
            <span className="absolute top-[1.35em] left-0">{letter}</span>
          </span>
        ))}
      </span>
    </a>
  )
}
