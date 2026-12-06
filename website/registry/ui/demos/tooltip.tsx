"use client"

import * as React from "react"

import { Tooltip, TooltipBubble, TooltipProvider } from "../tooltip"

const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
const icons = {
  prev: "M10 3.5L5.5 8l4.5 4.5",
  next: "M6 3.5L10.5 8 6 12.5",
  plus: "M8 3v10M3 8h10",
  bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3",
  print: "M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z",
  filter: "M2.5 4h11M4.5 8h7M6.5 12h3",
  rooms: "M2.5 3h4.5v10H2.5zM9 3h4.5v4.5H9zM9 9.5h4.5V13H9z",
}

const button =
  "grid size-9 shrink-0 place-items-center rounded-button border border-input bg-background text-foreground hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// A drawn control for the still examples: looks like the buttons, does nothing.
function Chip({ d }: { d: string }) {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-button border border-input bg-background text-foreground">
      <Icon d={d} />
    </span>
  )
}

const sides = [
  { side: "top", title: "Previous day", d: icons.prev, layout: "flex-col" },
  { side: "right", title: "Filter visits", d: icons.filter, layout: "flex-row-reverse" },
  { side: "bottom", title: "Next day", d: icons.next, layout: "flex-col-reverse" },
  { side: "left", title: "Print the list", d: icons.print, layout: "flex-row" },
] as const

export default function TooltipDemo() {
  return (
    <TooltipProvider>
      <div className="grid gap-8">
        <div className="overflow-hidden rounded-card border border-border">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3 bg-card px-4 py-3 text-card-foreground">
            <div className="flex items-center gap-1.5">
              <Tooltip title="Previous day" shortcut={["["]}>
                <button type="button" aria-label="Previous day" className={button}><Icon d={icons.prev} /></button>
              </Tooltip>
              <Tooltip title="Next day" shortcut={["]"]}>
                <button type="button" aria-label="Next day" className={button}><Icon d={icons.next} /></button>
              </Tooltip>
            </div>
            <p className="mr-auto font-pack-heading tracking-tight">Thursday 14 May</p>
            <div className="flex items-center gap-1.5">
              <Tooltip
                side="bottom"
                title="Send reminders now"
                description="Texts the 3 people booked for tomorrow who have not confirmed yet."
                shortcut={["⇧", "R"]}
              >
                <button type="button" aria-label="Send reminders now" className={button}><Icon d={icons.bell} /></button>
              </Tooltip>
              <Tooltip side="bottom" title="Show by room">
                <button type="button" aria-label="Show by room" className={button}><Icon d={icons.rooms} /></button>
              </Tooltip>
              <Tooltip side="bottom" title="Filter visits" shortcut={["F"]}>
                <button type="button" aria-label="Filter visits" className={button}><Icon d={icons.filter} /></button>
              </Tooltip>
              <Tooltip side="bottom" title="Print the list" shortcut={["⌘", "P"]}>
                <button type="button" aria-label="Print the list" className={button}><Icon d={icons.print} /></button>
              </Tooltip>
              <Tooltip
                side="bottom"
                align="end"
                title="Book a visit"
                description="Opens the next free time with Dr Okafor. Hold Shift to pick the clinician first."
                shortcut={["B"]}
              >
                <button type="button" aria-label="Book a visit" className="grid size-9 shrink-0 place-items-center rounded-button bg-foreground text-background hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  <Icon d={icons.plus} />
                </button>
              </Tooltip>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-border bg-border text-sm sm:grid-cols-4">
            {[
              ["Visits", "12"],
              ["Confirmed", "9"],
              ["Waiting list", "3"],
              ["Room 3 free from", "14:00"],
            ].map(([term, value]) => (
              <div key={term} className="bg-background px-4 py-3">
                <dt className="text-[0.8125rem] text-muted-foreground">{term}</dt>
                <dd className="text-lg font-pack-heading tabular-nums tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="-mt-3 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Point at a button in the toolbar, or Tab to it.</span>{" "}
          The tooltip shows on focus as well as hover, and Escape hides it.
          Below are the two kinds, shown still.
        </p>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="grid grid-rows-[auto_1fr] gap-3">
            <h3 className="text-sm font-medium">Plain, on four sides</h3>
            <div className="grid auto-rows-fr grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border">
              {sides.map((item) => (
                <div key={item.side} className="grid min-h-32 place-items-center bg-background">
                  <div className={"flex items-center gap-2.5 " + item.layout}>
                    <TooltipBubble side={item.side} title={item.title} />
                    <Chip d={item.d} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid content-start gap-3">
            <h3 className="text-sm font-medium">Rich, with a line and a shortcut</h3>
            <div className="grid gap-px overflow-hidden rounded-card border border-border bg-border">
              <div className="flex min-h-32 flex-col items-center justify-center gap-2.5 bg-background px-4 py-5">
                <Chip d={icons.bell} />
                <TooltipBubble
                  side="bottom"
                  title="Send reminders now"
                  description="Texts the 3 people booked for tomorrow who have not confirmed yet."
                  shortcut={["⇧", "R"]}
                />
              </div>
              <div className="flex min-h-32 flex-wrap items-center justify-center gap-x-6 gap-y-3 bg-background px-4 py-5">
                <div className="flex flex-col items-center gap-2.5">
                  <TooltipBubble side="top" title="Book a visit" shortcut={["B"]} />
                  <span aria-hidden="true" className="grid size-9 place-items-center rounded-button bg-foreground text-background">
                    <Icon d={icons.plus} />
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2.5">
                  <TooltipBubble side="top" title="Print the list" shortcut={["⌘", "P"]} />
                  <Chip d={icons.print} />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </TooltipProvider>
  )
}
