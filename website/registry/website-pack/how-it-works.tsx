// designlang Website pack: how it works steps.
// Written for the pack; no third-party code. Each step has a small drawing of
// what you do in it; the numbers sit on a line that runs through the steps.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HowItWorksStep = {
  title: string
  description: string
  time?: string
  /** One of the drawn pictures, or your own node. */
  visual?: "hours" | "link" | "reminder" | React.ReactNode
}

export type HowItWorksProps = {
  title?: string
  description?: string
  steps?: HowItWorksStep[]
  className?: string
}

const defaultSteps: HowItWorksStep[] = [
  { title: "Set your hours", description: "Tell Harbor when each room and clinician is open. Import an existing calendar if you have one.", time: "About 20 minutes", visual: "hours" },
  { title: "Share your booking page", description: "Put the link on your site, in your email footer and on the door. Patients book without calling.", time: "One link", visual: "link" },
  { title: "Let the reminders run", description: "Texts go out the day before. Cancellations go to the waiting list. You see it all in one calendar.", time: "Nothing to do", visual: "reminder" },
]

export function HowItWorks({
  title = "Running by this afternoon",
  description = "Three steps, and the third one is doing nothing.",
  steps = defaultSteps,
  className,
}: HowItWorksProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-title font-pack-display tracking-display text-balance">
            {title}
          </h2>
          {description ? (
            <p className="mt-3 text-body text-muted-foreground">{description}</p>
          ) : null}
        </div>

        {/* A real sequence, so the steps are an ordered list and are numbered. */}
        <ol className="mt-12 grid gap-y-10 md:grid-cols-3 md:gap-x-6">
          {steps.map((step, index) => (
            <li key={step.title} className="group relative pl-12 md:pl-0">
              {/* The line: down the side on a phone, across the top above that. */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute left-4 top-0 w-px bg-border md:left-0 md:top-4 md:h-px md:w-[calc(100%+1.5rem)]",
                  index === steps.length - 1
                    ? "h-8 md:w-full"
                    : "h-[calc(100%+2.5rem)]"
                )}
              />
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 grid size-8 place-items-center rounded-full border border-input bg-background text-sm font-medium tabular-nums transition-colors group-hover:border-transparent group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none"
              >
                {index + 1}
              </span>
              <div className="md:pt-14">
                <div
                  aria-hidden="true"
                  className="flex h-44 items-center justify-center overflow-hidden rounded-card border border-border bg-card p-5 text-card-foreground"
                >
                  {typeof step.visual === "string" || !step.visual
                    ? visuals[(step.visual as string) ?? "hours"]
                    : step.visual}
                </div>
                <h3 className="mt-5 text-lg font-pack-heading tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-1.5 max-w-[36ch] text-sm leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
                {step.time ? (
                  <p className="mt-3 inline-flex h-6 items-center rounded-button border border-border px-2 text-xs font-medium">
                    {step.time}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

const visuals: Record<string, React.ReactNode> = {
  // Opening hours, one row a day, with a switch.
  hours: (
    <div className="grid w-full max-w-[15rem] gap-2 text-xs">
      {[
        ["Monday", "08:00 to 17:00", true],
        ["Tuesday", "08:00 to 17:00", true],
        ["Wednesday", "08:00 to 12:30", true],
        ["Saturday", "Closed", false],
      ].map(([day, hours, open]) => (
        <div
          key={day as string}
          className="flex items-center gap-2 rounded-button border border-border bg-background px-2.5 py-1.5"
        >
          <span className="w-[4.5rem] font-medium text-foreground">{day}</span>
          <span className="flex-1 tabular-nums text-muted-foreground">{hours}</span>
          <span
            className={cn(
              "flex h-4 w-7 items-center rounded-full p-0.5",
              open ? "justify-end bg-primary" : "border border-input"
            )}
          >
            <span
              className={cn(
                "size-3 rounded-full",
                open ? "bg-primary-foreground" : "bg-muted-foreground"
              )}
            />
          </span>
        </div>
      ))}
    </div>
  ),
  // The booking link in an address bar, ready to copy.
  link: (
    <div className="w-full max-w-[16rem] text-xs">
      <div className="flex items-center gap-2 rounded-button border border-input bg-background p-1.5 pl-3">
        <span className="min-w-0 flex-1 truncate text-foreground">
          harbor.example/northgate
        </span>
        <span className="inline-flex h-7 items-center rounded-[calc(var(--radius-button)-2px)] bg-primary px-2.5 font-medium text-primary-foreground">
          Copy
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-muted-foreground">
        {["Website", "Email footer", "The door"].map((place) => (
          <span
            key={place}
            className="rounded-button border border-dashed border-input px-1 py-3"
          >
            {place}
          </span>
        ))}
      </div>
    </div>
  ),
  // A reminder and its answer.
  reminder: (
    <div className="grid w-full max-w-[15rem] gap-2 text-xs">
      <p className="rounded-card rounded-bl-none border border-border bg-background px-3 py-2 text-foreground">
        You are booked tomorrow at 09:30. Still coming?
      </p>
      <p className="ml-auto rounded-card rounded-br-none bg-primary px-3 py-2 font-medium text-primary-foreground">
        Yes, see you then
      </p>
      <p className="ml-auto flex items-center gap-1.5 text-muted-foreground">
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
        </svg>
        Confirmed
      </p>
    </div>
  ),
}
