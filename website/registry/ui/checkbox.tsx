"use client"

// designlang UI: checkbox.
// Built on Radix Checkbox (MIT); styling and composition written for the library.
// A checkbox with checked, indeterminate and disabled states. The tick draws
// itself in and the dash grows from the middle; the box presses in slightly
// under the pointer. With a label it renders as a row (box, label and a
// description). CheckboxGroup wraps a set in a fieldset with a legend, a hint
// and an error, and can own the list of checked values.

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/* Group ------------------------------------------------------------------ */

type GroupContextValue = {
  value: string[]
  toggle: (value: string, on: boolean) => void
  name?: string
  disabled: boolean
  invalid: boolean
}

const GroupContext = React.createContext<GroupContextValue | null>(null)

export type CheckboxGroupProps = Omit<
  React.ComponentProps<"fieldset">,
  "defaultValue" | "onChange"
> & {
  /** The group's name, read before each option. */
  legend: React.ReactNode
  /** Keeps the legend for screen readers only, e.g. under a "select all" box. */
  hideLegend?: boolean
  /** Help shown under the legend. */
  hint?: React.ReactNode
  /** When set, every box is marked invalid and this is shown under the set. */
  error?: React.ReactNode
  /** The values of the checked options, when the group owns them. */
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  /** Given to every checkbox in the group, for forms. */
  name?: string
}

export function CheckboxGroup({
  legend,
  hideLegend = false,
  hint,
  error,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  name,
  disabled = false,
  className,
  children,
  ...props
}: CheckboxGroupProps) {
  const base = React.useId()
  const hintId = `${base}-hint`
  const errorId = `${base}-error`
  const [inner, setInner] = React.useState(defaultValue)
  const value = valueProp ?? inner

  const toggle = React.useCallback(
    (item: string, on: boolean) => {
      const next = on
        ? Array.from(new Set([...value, item]))
        : value.filter((v) => v !== item)
      setInner(next)
      onValueChange?.(next)
    },
    [value, onValueChange]
  )

  const context = React.useMemo(
    () => ({ value, toggle, name, disabled, invalid: Boolean(error) }),
    [value, toggle, name, disabled, error]
  )

  return (
    <GroupContext.Provider value={context}>
      <fieldset
        data-slot="checkbox-group"
        disabled={disabled}
        aria-describedby={
          [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
          undefined
        }
        className={cn("m-0 grid min-w-0 gap-3 border-0 p-0", className)}
        {...props}
      >
        {/* A legend sits outside the grid, so its spacing is its own margin. */}
        <legend
          className={cn(
            "p-0 text-sm font-medium text-foreground",
            hideLegend ? "sr-only" : hint ? "mb-1" : "mb-3"
          )}
        >
          {legend}
        </legend>
        {hint ? (
          <p id={hintId} className="text-sm text-muted-foreground">
            {hint}
          </p>
        ) : null}
        {children}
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
      </fieldset>
    </GroupContext.Provider>
  )
}

/* Checkbox --------------------------------------------------------------- */

export type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** With a label the box renders as a row: box, label, description. */
  label?: React.ReactNode
  description?: React.ReactNode
  /** Classes for the row (only used with a label). */
  rowClassName?: string
}

export function Checkbox({
  label,
  description,
  rowClassName,
  className,
  id: idProp,
  value,
  checked: checkedProp,
  onCheckedChange,
  disabled: disabledProp,
  name: nameProp,
  ...props
}: CheckboxProps) {
  const auto = React.useId()
  const id = idProp ?? `${auto}-checkbox`
  const descriptionId = `${auto}-description`
  const group = React.useContext(GroupContext)

  // Inside a CheckboxGroup with a value, the group decides.
  const inGroup = group !== null && typeof value === "string"
  const checked = inGroup ? group.value.includes(value) : checkedProp
  const disabled = disabledProp ?? (group?.disabled || undefined)

  const control = (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      id={id}
      value={value}
      name={nameProp ?? group?.name}
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => {
        if (inGroup) group.toggle(value, next === true)
        onCheckedChange?.(next)
      }}
      aria-describedby={label && description ? descriptionId : props["aria-describedby"]}
      aria-invalid={props["aria-invalid"] ?? (group?.invalid || undefined)}
      className={cn(
        focusRing,
        "group/checkbox relative grid size-[1.125rem] shrink-0 cursor-pointer place-items-center rounded-[min(var(--radius-button),0.3125rem)] border border-input bg-background text-primary-foreground transition-[background-color,border-color,scale] duration-150 motion-reduce:transition-none",
        // A larger invisible hit area than the drawn box.
        "before:absolute before:-inset-2.5 before:content-['']",
        "active:scale-90 disabled:cursor-not-allowed disabled:active:scale-100 aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
        label ? "mt-0.5" : "disabled:opacity-50",
        className
      )}
      {...props}
    >
      {/* Kept mounted so the tick can draw out as well as in. */}
      <CheckboxPrimitive.Indicator forceMount className="grid place-items-center">
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className="size-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="m2.5 6.5 2.5 2.5 4.5-5.5"
            pathLength={1}
            className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-200 ease-out group-data-[state=checked]/checkbox:[stroke-dashoffset:0] motion-reduce:transition-none"
          />
          <path
            d="M2.5 6h7"
            className="origin-center scale-x-0 [transform-box:fill-box] transition-[scale] duration-150 ease-out group-data-[state=indeterminate]/checkbox:scale-x-100 motion-reduce:transition-none"
          />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )

  if (!label) return control

  return (
    <div
      data-slot="checkbox-row"
      data-disabled={disabled || undefined}
      className={cn("flex items-start gap-3 data-[disabled]:opacity-60", rowClassName)}
    >
      {control}
      <div className="grid min-w-0 gap-0.5">
        <label
          htmlFor={id}
          className={cn(
            "cursor-pointer text-sm font-medium text-foreground",
            disabled && "cursor-not-allowed"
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
