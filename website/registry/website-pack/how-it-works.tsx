// designlang Website pack: how it works steps.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type HowItWorksStep = { title: string; description: string; time?: string }

export type HowItWorksProps = {
  title?: string
  steps?: HowItWorksStep[]
  className?: string
}

const defaultSteps: HowItWorksStep[] = [
  { title: "Set your hours", description: "Tell Harbor when each room and clinician is open. Import an existing calendar if you have one.", time: "About 20 minutes" },
  { title: "Share your booking page", description: "Put the link on your site, in your email footer and on the door. Patients book without calling.", time: "One link" },
  { title: "Let the reminders run", description: "Texts go out the day before. Cancellations go to the waiting list. You see it all in one calendar.", time: "Nothing to do" },
]

export function HowItWorks({
  title = "Running by this afternoon",
  steps = defaultSteps,
  className,
}: HowItWorksProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="text-title font-pack-display tracking-display text-balance">
          {title}
        </h2>

        {/* A real sequence, so the steps are an ordered list and are numbered. */}
        <ol className="mt-12 grid md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="relative border-l border-border pb-10 pl-6 last:pb-0 md:border-l-0 md:border-t md:pb-0 md:pl-0 md:pr-10 md:pt-8"
            >
              <span
                aria-hidden="true"
                className="absolute -left-px top-0 h-8 w-px bg-primary md:-top-px md:left-0 md:h-px md:w-12"
              />
              <p
                aria-hidden="true"
                className="text-display font-pack-display tracking-display text-muted-foreground"
              >
                {index + 1}
              </p>
              <h3 className="mt-4 text-xl font-pack-heading tracking-tight">
                {step.title}
              </h3>
              <p className="mt-2 max-w-[36ch] text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
              {step.time ? (
                <p className="mt-4 text-sm font-medium">{step.time}</p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
