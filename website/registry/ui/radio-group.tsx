"use client"

// designlang UI: radio group.
// Built on Radix RadioGroup (MIT); styling and composition written for the library.
// One choice from a short set, in two looks: a plain list (dot, label and a
// description) and cards, where each option is a bordered card with a title,
// a detail line and an optional note at the end; the chosen card takes a
// darker edge. The group can carry its own label, hint and error.

import * as React from "react"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export type RadioGroupVariant = "list" | "card"

const VariantContext = React.createContext<RadioGroupVariant>("list")

/* Group ------------------------------------------------------------------ */

export type RadioGroupProps = React.ComponentProps<typeof RadioGroupPrimitive.Root> & {
  variant?: RadioGroupVariant
  /** Names the group. Without it, pass aria-label or aria-labelledby. */
  label?: React.ReactNode
  /** Help shown under the label. */
  hint?: React.ReactNode
  /** When set, the group is marked invalid and this is shown under it. */
  error?: React.ReactNode
  /** Classes for the wrapper around the label, the options and the messages. */
  wrapperClassName?: string
}

const layouts: Record<RadioGroupVariant, string> = {
  list: "grid gap-3",
  card: "grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))]",
}

export function RadioGroup({
  variant = "list",
  label,
  hint,
  error,
  wrapperClassName,
  className,
  ...props
}: RadioGroupProps) {
  const base = React.useId()
  const labelId = `${base}-label`
  const hintId = `${base}-hint`
  const errorId = `${base}-error`
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined

  const root = (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      data-variant={variant}
      aria-labelledby={label && !props["aria-label"] ? labelId : undefined}
      aria-describedby={describedBy}
      aria-invalid={error ? true : undefined}
      className={cn(layouts[variant], className)}
      {...props}
    />
  )

  return (
    <VariantContext.Provider value={variant}>
      {label || hint || error ? (
        <div data-slot="radio-group-field" className={cn("grid min-w-0 gap-3", wrapperClassName)}>
          {label || hint ? (
            <div className="grid gap-1">
              {label ? (
                <span id={labelId} className="text-sm font-medium text-foreground">
                  {label}
                </span>
              ) : null}
              {hint ? (
                <p id={hintId} className="text-sm text-muted-foreground">
                  {hint}
                </p>
              ) : null}
            </div>
          ) : null}
          {root}
          {error ? (
            <p
              id={errorId}
              className="flex items-start gap-1.5 text-sm font-medium text-foreground"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="mt-0.5 size-4 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8 2 14.5 13.5h-13L8 2Z" />
                <path d="M8 6.5v3M8 11.5v.01" />
              </svg>
              <span>{error}</span>
            </p>
          ) : null}
        </div>
      ) : (
        root
      )}
    </VariantContext.Provider>
  )
}

/* Item ------------------------------------------------------------------- */

export type RadioGroupItemProps = React.ComponentProps<
  typeof RadioGroupPrimitive.Item
> & {
  /** The option's name: the label in a list, the title on a card. */
  label?: React.ReactNode
  /** A second, quieter line. */
  description?: React.ReactNode
  /** Cards only: a short note at the end of the title line, such as "2 to 3 days". */
  aside?: React.ReactNode
  /** Classes for the row or card around the dot. */
  rowClassName?: string
}

function Dot({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio"
      className={cn(
        focusRing,
        "group/radio relative grid size-[1.125rem] shrink-0 cursor-pointer place-items-center rounded-full border border-input bg-background text-primary-foreground transition-[background-color,border-color,scale] duration-150 motion-reduce:transition-none",
        "before:absolute before:-inset-2.5 before:rounded-full before:content-['']",
        "active:scale-90 disabled:cursor-not-allowed disabled:active:scale-100 data-[state=checked]:border-primary data-[state=checked]:bg-primary",
        className
      )}
      {...props}
    >
      {/* Kept mounted so the dot can shrink away as well as grow in. */}
      <RadioGroupPrimitive.Indicator
        forceMount
        className="size-1.5 scale-0 rounded-full bg-current transition-[scale] duration-200 ease-[cubic-bezier(0.3,1.4,0.5,1)] group-data-[state=checked]/radio:scale-100 motion-reduce:transition-none"
      />
    </RadioGroupPrimitive.Item>
  )
}

export function RadioGroupItem({
  label,
  description,
  aside,
  rowClassName,
  className,
  id: idProp,
  ...props
}: RadioGroupItemProps) {
  const variant = React.useContext(VariantContext)
  const auto = React.useId()
  const id = idProp ?? `${auto}-radio`
  const labelId = `${auto}-label`
  const descriptionId = `${auto}-description`

  if (!label) {
    return <Dot id={id} className={cn("disabled:opacity-50", className)} {...props} />
  }

  if (variant === "card") {
    // The whole card is the label, so a click anywhere on it chooses; the
    // name and detail are tied to the dot separately so they read in order.
    return (
      <label
        htmlFor={id}
        data-slot="radio-card"
        data-disabled={props.disabled || undefined}
        className={cn(
          "relative flex min-w-0 cursor-pointer items-start gap-3 rounded-card border border-border bg-background p-4 text-foreground transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
          "hover:border-input has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-foreground",
          "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
          "data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 data-[disabled]:hover:border-border",
          rowClassName
        )}
      >
        <Dot
          id={id}
          aria-labelledby={labelId}
          aria-describedby={description ? descriptionId : undefined}
          className={cn("mt-px focus-visible:outline-none", className)}
          {...props}
        />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <span className="flex items-baseline justify-between gap-3">
            <span id={labelId} className="text-sm font-medium">
              {label}
            </span>
            {aside ? (
              <span className="shrink-0 text-[0.8125rem] text-muted-foreground tabular-nums">
                {aside}
              </span>
            ) : null}
          </span>
          {description ? (
            <span id={descriptionId} className="text-sm text-muted-foreground">
              {description}
            </span>
          ) : null}
        </span>
      </label>
    )
  }

  return (
    <div
      data-slot="radio-row"
      data-disabled={props.disabled || undefined}
      className={cn("flex items-start gap-3 data-[disabled]:opacity-60", rowClassName)}
    >
      <Dot
        id={id}
        aria-describedby={description ? descriptionId : undefined}
        className={cn("mt-0.5", className)}
        {...props}
      />
      <div className="grid min-w-0 gap-0.5">
        <label
          htmlFor={id}
          className={cn(
            "cursor-pointer text-sm font-medium text-foreground",
            props.disabled && "cursor-not-allowed"
          )}
        >
          {label}
        </label>
        {description ? (
          <p id={descriptionId} className="text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  )
}
