"use client"

// designlang UI: accordion.
// Built on Radix Accordion (MIT); styling and composition written for the library.
// One section open at a time or several. A row can carry a leading icon and
// a trailing line that sums up what is inside. The height animates with CSS
// grid rows, and not at all under reduced motion.

import * as React from "react"
import { Accordion as AccordionPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const looks = {
  /** A bordered panel with a hairline between rows. */
  panel:
    "divide-y divide-border overflow-hidden rounded-card border border-border bg-card text-card-foreground [--accordion-pad:1.25rem]",
  /** Rows only, ruled above and below, for use inside a page or a card. */
  plain: "divide-y divide-border border-y border-border [--accordion-pad:0rem]",
}

export type AccordionProps = React.ComponentProps<
  typeof AccordionPrimitive.Root
> & {
  look?: keyof typeof looks
}

export function Accordion({ look = "panel", className, ...props }: AccordionProps) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn(looks[look], className)}
      {...props}
    />
  )
}

export function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("group/item", className)}
      {...props}
    />
  )
}

export type AccordionTriggerProps = React.ComponentProps<
  typeof AccordionPrimitive.Trigger
> & {
  /** Drawn in a small tile before the title. */
  icon?: React.ReactNode
  /** A short line after the title, such as the current setting. */
  meta?: React.ReactNode
  /** The heading level the row sits at in the page. */
  level?: 2 | 3 | 4 | 5
}

export function AccordionTrigger({
  icon,
  meta,
  level = 3,
  className,
  children,
  ...props
}: AccordionTriggerProps) {
  return (
    <AccordionPrimitive.Header asChild>
      {React.createElement(
        `h${level}`,
        { className: "flex" },
        <AccordionPrimitive.Trigger
          data-slot="accordion-trigger"
          className={cn(
            "group/trigger flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 px-(--accordion-pad) py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
            className
          )}
          {...props}
        >
          {icon ? (
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-button border border-border bg-background text-foreground group-data-[state=open]/trigger:border-foreground group-data-[state=open]/trigger:bg-foreground group-data-[state=open]/trigger:text-background [&_svg]:size-4"
            >
              {icon}
            </span>
          ) : null}
          <span className="flex min-w-0 flex-1 flex-col gap-x-4 gap-y-0.5 sm:flex-row sm:items-baseline sm:justify-between">
            <span className="text-[0.9375rem] font-pack-heading tracking-tight text-foreground">
              {children}
            </span>
            {meta ? (
              <span
                data-slot="accordion-meta"
                className="truncate text-sm font-normal text-muted-foreground"
              >
                {meta}
              </span>
            ) : null}
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/trigger:rotate-180 motion-reduce:transition-none"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </AccordionPrimitive.Trigger>
      )}
    </AccordionPrimitive.Header>
  )
}

export type AccordionContentProps = Omit<
  React.ComponentProps<typeof AccordionPrimitive.Content>,
  "forceMount"
> & {
  /** Lines the content up with the title when the rows have icons. */
  inset?: boolean
}

// The content stays mounted so the row can animate between 0fr and 1fr. The
// animated grid is an inner element, because Radix stops its own element
// from animating while it measures. Closed content is `invisible`, which
// takes it out of the tab order and away from screen readers.
export function AccordionContent({
  inset = false,
  className,
  children,
  ...props
}: AccordionContentProps) {
  return (
    <AccordionPrimitive.Content
      forceMount
      data-slot="accordion-content"
      className="group/content"
      {...props}
    >
      <div className="grid transition-[grid-template-rows,visibility] duration-300 ease-out group-data-[state=closed]/content:invisible group-data-[state=closed]/content:grid-rows-[0fr] group-data-[state=open]/content:grid-rows-[1fr] motion-reduce:transition-none">
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "px-(--accordion-pad) pb-5 text-sm text-foreground",
              inset && "sm:pl-[calc(var(--accordion-pad)+3.125rem)]",
              className
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </AccordionPrimitive.Content>
  )
}
