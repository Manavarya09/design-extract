"use client"

// designlang effects: Expanding list.
// Written for the library; no third-party code.
// A row of panels: one is open and wide, the rest are narrow strips with an
// icon and a turned label. Choosing a strip makes it grow while the open one
// shrinks, and their contents cross-fade without the text reflowing. In a
// narrow container the row becomes a stack that opens downward.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useReducedMotion } from "./lib/fx"

export type ExpandingListItem = {
  /** Short name, shown on the strip. */
  label: string
  /** Heading of the open panel. */
  title: string
  /** A sentence or two under the heading. */
  text: string
  /** A small picture for the strip, usually an SVG that fills its box. */
  icon?: React.ReactNode
  /** A larger picture for the open panel. */
  art?: React.ReactNode
  /** Where the open panel's link goes. Without it there is no link. */
  href?: string
  linkLabel?: string
}

export type ExpandingListProps = {
  items?: ExpandingListItem[]
  /** Which panel is open at the start, counting from 0. */
  defaultOpen?: number
  /** Seconds a panel takes to open. */
  duration?: number
  /** What opens a panel: a click (or Enter and Space), or also resting the pointer on it. */
  openOn?: "click" | "hover"
  /** Width of a closed strip, in pixels. */
  collapsedSize?: number
  /** Height of the row, in pixels. In the stacked layout it is the height of the open panel. */
  height?: number
  /** Space between panels, in pixels. */
  gap?: number
  /** Open the panels in turn by itself, while nobody is using it. */
  autoplay?: boolean
  className?: string
}

const NO_ITEMS: ExpandingListItem[] = []

export function ExpandingList({
  items = NO_ITEMS,
  defaultOpen = 0,
  duration = 0.65,
  openOn = "click",
  collapsedSize = 76,
  height = 380,
  gap = 8,
  autoplay = false,
  className,
}: ExpandingListProps) {
  const uid = React.useId()
  const reduced = useReducedMotion()
  const count = items.length
  const [chosen, setChosen] = React.useState(defaultOpen)
  const open = clamp(Math.round(chosen), 0, Math.max(count - 1, 0))
  const heads = React.useRef<(HTMLButtonElement | null)[]>([])

  React.useEffect(() => setChosen(defaultOpen), [defaultOpen])

  // Opening in turn by itself. It waits while the pointer or the focus is inside.
  const busy = React.useRef(false)
  React.useEffect(() => {
    if (!autoplay || reduced || count < 2) return
    const timer = setInterval(() => {
      if (!busy.current) setChosen((i) => (clamp(Math.round(i), 0, count - 1) + 1) % count)
    }, 2300)
    return () => clearInterval(timer)
  }, [autoplay, reduced, count])

  const onKeyDown = (event: React.KeyboardEvent, i: number) => {
    const to: Record<string, number> = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: count - 1 }
    if (!(event.key in to)) return
    event.preventDefault()
    heads.current[(to[event.key] + count) % count]?.focus()
  }

  // A strip in the stacked layout is a row, so it is kept to a row's height.
  const strip = clamp(collapsedSize, 48, 64)
  const vars = {
    "--fx-xl-c": `${collapsedSize}px`,
    "--fx-xl-strip": `${strip}px`,
    "--fx-xl-h": `${height}px`,
    "--fx-xl-d": `${Math.max(duration, 0)}s`,
    "--fx-xl-rest": `${Math.max(count - 1, 0) * (collapsedSize + gap)}px`,
    "--fx-xl-stack": `${Math.max(count - 1, 0) * (strip + gap) + height}px`,
    gap,
  } as React.CSSProperties

  return (
    <div
      className={cn("@container w-full", className)}
      onPointerEnter={() => (busy.current = true)}
      onPointerLeave={() => (busy.current = false)}
      onFocus={() => (busy.current = true)}
      onBlur={() => (busy.current = false)}
    >
      <div className="flex h-[var(--fx-xl-stack)] flex-col @xl:h-[var(--fx-xl-h)] @xl:flex-row" style={vars}>
        {items.map((item, i) => {
          const isOpen = i === open
          return (
            <div
              key={i}
              data-open={isOpen}
              onPointerEnter={openOn === "hover" ? (event) => event.pointerType !== "touch" && setChosen(i) : undefined}
              className="group relative min-h-0 min-w-0 shrink-0 grow-0 basis-[var(--fx-xl-strip)] overflow-hidden rounded-card border border-border bg-card transition-[flex-grow,border-color,box-shadow] duration-[var(--fx-xl-d)] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none data-[open=true]:grow-[1000] data-[open=true]:border-input data-[open=true]:shadow-[0_30px_70px_-36px_color-mix(in_oklab,var(--primary)_85%,transparent)] @xl:basis-[var(--fx-xl-c)]"
            >
              {/* Light in one corner of the open panel. A layer of its own, so the text keeps a plain background. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,color-mix(in_oklab,var(--primary)_42%,transparent),transparent_62%)] opacity-0 transition-opacity duration-[var(--fx-xl-d)] motion-reduce:transition-none group-data-[open=true]:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_oklab,var(--primary)_26%,transparent),transparent_55%)] transition-opacity duration-[var(--fx-xl-d)] motion-reduce:transition-none group-data-[open=true]:opacity-0"
              />
              <h3>
                <button
                  ref={(el) => {
                    heads.current[i] = el
                  }}
                  type="button"
                  id={`${uid}-head-${i}`}
                  aria-expanded={isOpen}
                  aria-controls={`${uid}-panel-${i}`}
                  aria-disabled={isOpen || undefined}
                  onClick={() => setChosen(i)}
                  onKeyDown={(event) => onKeyDown(event, i)}
                  className="absolute inset-0 cursor-pointer rounded-[inherit] text-left text-foreground group-data-[open=true]:cursor-default focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="absolute top-0 left-0 flex h-[var(--fx-xl-strip)] w-full items-center gap-3 px-3.5 opacity-100 transition-opacity delay-[calc(var(--fx-xl-d)*0.4)] duration-[calc(var(--fx-xl-d)*0.45)] motion-reduce:transition-none group-data-[open=true]:opacity-0 group-data-[open=true]:delay-0 group-data-[open=true]:duration-[calc(var(--fx-xl-d)*0.2)] @xl:h-[var(--fx-xl-h)] @xl:w-[var(--fx-xl-c)] @xl:flex-col @xl:justify-between @xl:px-0 @xl:py-5">
                    {item.icon ? (
                      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-button border border-input bg-background [&>svg]:size-5">
                        {item.icon}
                      </span>
                    ) : null}
                    <span className="text-sm font-medium whitespace-nowrap @xl:rotate-180 @xl:[writing-mode:vertical-rl]">{item.label}</span>
                    <span aria-hidden="true" className="ml-auto text-xs text-muted-foreground tabular-nums @xl:order-first @xl:ml-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </span>
                </button>
              </h3>
              {/* A box of fixed size that the growing panel uncovers, so nothing inside is squeezed. */}
              <div
                role="region"
                id={`${uid}-panel-${i}`}
                aria-labelledby={`${uid}-head-${i}`}
                aria-hidden={isOpen ? undefined : true}
                inert={!isOpen}
                className="pointer-events-none absolute top-0 left-0 flex h-[var(--fx-xl-h)] w-[calc(100cqw-2px)] translate-y-2 flex-col p-5 opacity-0 transition-[opacity,translate] duration-[calc(var(--fx-xl-d)*0.25)] motion-reduce:transition-none group-data-[open=true]:translate-y-0 group-data-[open=true]:opacity-100 group-data-[open=true]:delay-[calc(var(--fx-xl-d)*0.3)] group-data-[open=true]:duration-[calc(var(--fx-xl-d)*0.6)] @xl:w-[calc(100cqw-var(--fx-xl-rest)-2px)] @xl:p-7"
              >
                <div aria-hidden="true" className="min-h-16 flex-1 [&>svg]:h-full [&>svg]:max-h-44 [&>svg]:w-auto [&>svg]:max-w-full">
                  {item.art}
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-ring shadow-[0_0_10px_1px_var(--ring)]" />
                  {item.label}
                </p>
                <p className="mt-2 text-xl leading-tight font-pack-heading text-balance text-foreground @xl:text-2xl">{item.title}</p>
                <p className="mt-2 max-w-[46ch] text-sm text-pretty text-muted-foreground @xl:text-base">{item.text}</p>
                {item.href ? (
                  <a
                    href={item.href}
                    className="pointer-events-auto mt-5 inline-flex h-10 items-center self-start rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground shadow-[0_10px_30px_-10px_var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {item.linkLabel || "Learn more"}
                  </a>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
