"use client"

// designlang UI: onboarding-steps.
// Written for the library; no third-party code.
// A multi-step set-up screen: a progress rail (a compact "Step 2 of 4" bar on
// small screens), a panel that holds each step's own form, Back and Continue,
// and a summary of every earlier step on the last one. The step can be
// controlled or left to the component.

import * as React from "react"

import { cn } from "@/lib/utils"

export type OnboardingStep = {
  id: string
  title: string
  /** A few words under the title in the rail. */
  hint?: string
  /** A sentence under the heading of the panel. */
  description?: string
  content: React.ReactNode
  /** What the summary on the last step says about this step. */
  summary?: React.ReactNode
  /** Adds "Skip for now" beside Continue. */
  optional?: boolean
  /** Set false to hold Continue until the step is filled in. */
  canContinue?: boolean
}

export type OnboardingStepsProps = {
  steps: OnboardingStep[]
  /** The current step, by index. Leave out to let the component keep it. */
  step?: number
  defaultStep?: number
  onStepChange?: (step: number) => void
  /** Called from the last step. A promise keeps the button busy until it settles. */
  onComplete?: () => void | Promise<void>
  brand?: string
  title?: string
  note?: string
  continueLabel?: string
  completeLabel?: string
  summaryTitle?: string
  className?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function OnboardingSteps({
  steps,
  step: controlled,
  defaultStep = 0,
  onStepChange,
  onComplete,
  brand = "Harbor",
  title = "Set up your clinic",
  note = "About four minutes. Everything here can be changed later in Settings.",
  continueLabel = "Continue",
  completeLabel = "Finish set-up",
  summaryTitle = "Check what you have set up",
  className,
}: OnboardingStepsProps) {
  const id = React.useId()
  const [inner, setInner] = React.useState(defaultStep)
  const last = steps.length - 1
  const index = Math.min(Math.max(controlled ?? inner, 0), last)
  const [furthest, setFurthest] = React.useState(index)
  const [finishing, setFinishing] = React.useState(false)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)
  const current = steps[index]
  const reached = Math.max(furthest, index)

  // After a move, focus lands on the new heading so the step is read out.
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus()
  }, [index])

  function go(next: number) {
    const target = Math.min(Math.max(next, 0), last)
    moved.current = true
    setFurthest((value) => Math.max(value, target))
    if (controlled === undefined) setInner(target)
    onStepChange?.(target)
  }

  async function finish() {
    if (finishing) return
    setFinishing(true)
    try {
      await onComplete?.()
    } finally {
      setFinishing(false)
    }
  }

  // A step is done once the person has moved past it, even after going back.
  const isDone = (position: number) => position !== index && position < reached
  const doneCount = steps.filter((_, position) => isDone(position)).length

  const summaries = steps.slice(0, last).filter((item) => item.summary !== undefined)

  return (
    <div
      data-slot="onboarding-steps"
      className={cn(
        "grid overflow-hidden rounded-card border border-border bg-background text-foreground lg:grid-cols-[18.5rem_minmax(0,1fr)]",
        className
      )}
    >
      {/* Small screens: one line and a segmented bar. */}
      <div data-slot="onboarding-bar" className="border-b border-border bg-card px-5 py-4 text-card-foreground sm:px-8 lg:hidden">
        <div className="flex items-baseline justify-between gap-4">
          <p className="min-w-0 truncate font-pack-heading">{title}</p>
          <p className="shrink-0 text-sm tabular-nums text-muted-foreground">
            Step {index + 1} of {steps.length}
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="Set-up progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={index + 1}
          aria-valuetext={`Step ${index + 1} of ${steps.length}: ${current.title}`}
          className="mt-3 flex gap-1.5"
        >
          {steps.map((item, position) => (
            <span
              key={item.id}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                position === index ? "bg-primary" : isDone(position) ? "bg-foreground" : "bg-input/40"
              )}
            />
          ))}
        </div>
      </div>

      {/* Desktop: the rail. */}
      <div data-slot="onboarding-rail" className="hidden flex-col border-r border-border bg-card px-7 py-8 text-card-foreground lg:flex">
        <p className="flex items-center gap-2.5 font-pack-heading">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-[0.5rem] bg-foreground text-background">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M4.5 3.5v9M11.5 3.5v9M4.5 8.5c2.3-2 4.7-2 7 0" />
            </svg>
          </span>
          {brand}
        </p>
        <h1 className="mt-10 text-xl font-pack-display tracking-display text-balance">{title}</h1>
        <p className="mt-1 text-sm tabular-nums text-muted-foreground">
          {doneCount} of {steps.length} steps done
        </p>

        <nav aria-label="Set-up steps" className="mt-7">
          <ol>
            {steps.map((item, position) => {
              const state = position === index ? "current" : isDone(position) ? "done" : "upcoming"
              return (
                <li key={item.id} className="relative pb-2 last:pb-0">
                  {position < last ? (
                    <span
                      aria-hidden="true"
                      className={cn("absolute bottom-0 left-[1.375rem] top-[2.875rem] w-px -translate-x-1/2", position < reached ? "bg-foreground" : "bg-input/50")}
                    />
                  ) : null}
                  <button
                    type="button"
                    disabled={position > reached}
                    aria-current={state === "current" ? "step" : undefined}
                    onClick={() => go(position)}
                    className={cn(
                      "flex w-full items-start gap-3.5 rounded-button p-2 text-left enabled:hover:bg-background disabled:cursor-default aria-[current=step]:bg-background aria-[current=step]:shadow-sm",
                      focus
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-full border text-xs font-medium tabular-nums",
                        state === "done" && "border-foreground bg-foreground text-background",
                        state === "current" && "border-transparent bg-primary text-primary-foreground",
                        state === "upcoming" && "border-input bg-background text-foreground"
                      )}
                    >
                      {state === "done" ? (
                        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                        </svg>
                      ) : (
                        position + 1
                      )}
                    </span>
                    <span className="min-w-0 pt-0.5 text-sm">
                      <span className={cn("block", state === "upcoming" ? "text-muted-foreground" : "font-medium text-foreground")}>
                        {item.title}
                      </span>
                      {item.hint ? <span className="mt-0.5 block text-muted-foreground">{item.hint}</span> : null}
                      <span className="sr-only">
                        {state === "done" ? ", done" : state === "current" ? ", current step" : ", not started"}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <p className="mt-auto flex gap-2.5 border-t border-border pt-5 text-sm text-muted-foreground">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="8" r="6.25" />
            <path d="M8 4.5V8l2.25 1.5" />
          </svg>
          {note}
        </p>
      </div>

      <section data-slot="onboarding-panel" aria-labelledby={`${id}-heading`} className="flex min-w-0 flex-col lg:min-h-[40rem]">
        <div key={current.id} className="flex-1 px-5 py-8 motion-safe:animate-pack-rise sm:px-8 lg:px-12 lg:py-10">
          <p className="hidden text-sm tabular-nums text-muted-foreground lg:block">
            Step {index + 1} of {steps.length}
          </p>
          <h2
            ref={headingRef}
            id={`${id}-heading`}
            tabIndex={-1}
            className="text-2xl font-pack-display tracking-display text-balance outline-none lg:mt-1"
          >
            {current.title}
          </h2>
          {current.description ? (
            <p className="mt-2 max-w-[56ch] text-muted-foreground text-pretty">{current.description}</p>
          ) : null}

          <div className="mt-7">{current.content}</div>

          {index === last && summaries.length ? (
            <div data-slot="onboarding-summary" className="mt-9">
              <h3 className="font-pack-heading">{summaryTitle}</h3>
              <dl className="mt-3 divide-y divide-border rounded-card border border-border bg-card text-card-foreground">
                {summaries.map((item) => (
                  <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 px-4 py-3.5 text-sm sm:grid-cols-[9rem_minmax(0,1fr)_auto]">
                    <dt className="flex items-center gap-2 font-medium">
                      <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-full bg-foreground text-background">
                        <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                        </svg>
                      </span>
                      {item.title}
                    </dt>
                    <dd className="col-start-1 row-start-2 text-muted-foreground sm:col-start-2 sm:row-start-1">{item.summary}</dd>
                    <dd className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1">
                      <button
                        type="button"
                        onClick={() => go(steps.indexOf(item))}
                        className={cn("rounded-sm font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground", focus)}
                      >
                        Edit<span className="sr-only"> {item.title}</span>
                      </button>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>

        <div data-slot="onboarding-actions" className="flex flex-wrap items-center gap-3 border-t border-border px-5 py-4 sm:px-8 lg:px-12">
          {index > 0 ? (
            <button
              type="button"
              onClick={() => go(index - 1)}
              className={cn("inline-flex h-11 items-center gap-2 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-card", focus)}
            >
              <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 6H2M5.5 2.5 2 6l3.5 3.5" />
              </svg>
              Back
            </button>
          ) : null}
          <div className="ml-auto flex items-center gap-3">
            {current.optional && index < last ? (
              <button
                type="button"
                onClick={() => go(index + 1)}
                className={cn("inline-flex h-11 items-center rounded-button px-3 text-sm font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground", focus)}
              >
                Skip for now
              </button>
            ) : null}
            <button
              type="button"
              disabled={current.canContinue === false}
              aria-busy={finishing || undefined}
              onClick={() => (index === last ? finish() : go(index + 1))}
              className={cn("relative inline-flex h-11 items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50", focus)}
            >
              <span className={cn("inline-flex items-center gap-2", finishing && "invisible")}>
                {index === last ? completeLabel : continueLabel}
                <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {index === last ? <path d="m2.5 6.5 2.25 2.25L9.5 3.5" /> : <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />}
                </svg>
              </span>
              {finishing ? (
                <span className="absolute inset-0 grid place-items-center">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
                  </svg>
                  <span className="sr-only">Finishing</span>
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}

export type OnboardingFieldProps = Omit<React.ComponentProps<"input">, "id"> & {
  label: string
  hint?: string
}

/** A labelled text field for a step's form. */
export function OnboardingField({ label, hint, className, ...props }: OnboardingFieldProps) {
  const id = React.useId()
  return (
    <div data-slot="onboarding-field" className={className}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={cn(
          "mt-2 h-11 w-full min-w-0 rounded-button border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground",
          focus
        )}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export type OnboardingSwitchProps = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** The accessible name, when there is no visible label tied to it. */
  label: string
  className?: string
}

/** An on/off switch (WAI-ARIA switch pattern: a button with role="switch"; Space and Enter flip it). */
export function OnboardingSwitch({ checked, onCheckedChange, label, className }: OnboardingSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-slot="onboarding-switch"
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-input bg-background aria-checked:border-foreground aria-checked:bg-foreground",
        focus,
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-4 rounded-full", checked ? "translate-x-[1.125rem] bg-background" : "translate-x-[0.1875rem] bg-muted-foreground")}
      />
    </button>
  )
}
