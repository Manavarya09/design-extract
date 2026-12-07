"use client"

// designlang UI: form fields.
// Built on Radix Checkbox, RadioGroup and Switch (MIT); styling and composition written for the library.
// A field set: Field ties a label, a hint and an error message to whatever
// control sits inside it; Input (with an icon or unit at either end),
// Textarea, Checkbox, RadioGroup and Switch pick that wiring up by themselves.

import * as React from "react"
import {
  Checkbox as CheckboxPrimitive,
  RadioGroup as RadioGroupPrimitive,
  Switch as SwitchPrimitive,
} from "radix-ui"

import { cn } from "@/lib/utils"

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/* Field ------------------------------------------------------------------ */

type FieldContextValue = {
  id: string
  labelId: string
  describedBy: string | undefined
  invalid: boolean
  disabled: boolean
  required: boolean
}

const FieldContext = React.createContext<FieldContextValue | null>(null)

/** What a control inside a Field needs to announce its label, hint and error. */
export function useField() {
  return React.useContext(FieldContext)
}

export type FieldProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode
  /** Help that is always shown under the label's control. */
  hint?: React.ReactNode
  /** When set, the control is marked invalid and this replaces the hint's place. */
  error?: React.ReactNode
  /** Set after the label, e.g. "Optional". */
  note?: React.ReactNode
  required?: boolean
  disabled?: boolean
  /** For a set of controls (a RadioGroup): the label names the group instead of one control. */
  group?: boolean
  children: React.ReactNode
}

export function Field({
  label,
  hint,
  error,
  note,
  required = false,
  disabled = false,
  group = false,
  className,
  children,
  ...props
}: FieldProps) {
  const base = React.useId()
  const id = `${base}-control`
  const labelId = `${base}-label`
  const hintId = `${base}-hint`
  const errorId = `${base}-error`
  const invalid = Boolean(error)
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") ||
    undefined

  const context = React.useMemo(
    () => ({ id, labelId, describedBy, invalid, disabled, required }),
    [id, labelId, describedBy, invalid, disabled, required]
  )
  const labelClass = "text-sm font-medium text-foreground"

  return (
    <FieldContext.Provider value={context}>
      <div
        data-slot="field"
        data-invalid={invalid || undefined}
        data-disabled={disabled || undefined}
        className={cn("grid content-start gap-1.5", className)}
        {...props}
      >
        <div className="flex items-baseline justify-between gap-3">
          {group ? (
            <span id={labelId} data-slot="field-label" className={labelClass}>
              {label}
            </span>
          ) : (
            <label
              id={labelId}
              htmlFor={id}
              data-slot="field-label"
              className={labelClass}
            >
              {label}
              {required ? (
                <span aria-hidden="true" className="ml-0.5">
                  *
                </span>
              ) : null}
            </label>
          )}
          {note ? (
            <span className="text-xs text-muted-foreground">{note}</span>
          ) : null}
        </div>
        {children}
        {error ? (
          <p
            id={errorId}
            data-slot="field-error"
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
        {hint ? (
          <p
            id={hintId}
            data-slot="field-hint"
            className="text-sm text-muted-foreground"
          >
            {hint}
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  )
}

// A control's own props win over what the Field offers.
function useControlProps(props: {
  id?: string
  disabled?: boolean
  required?: boolean
  "aria-describedby"?: string
  "aria-invalid"?: React.AriaAttributes["aria-invalid"]
}) {
  const field = useField()
  return {
    id: props.id ?? field?.id,
    disabled: props.disabled ?? (field?.disabled || undefined),
    required: props.required ?? (field?.required || undefined),
    "aria-describedby": props["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field?.invalid || undefined),
  }
}

/* Input ------------------------------------------------------------------ */

const boxClass =
  "rounded-button border border-input bg-background text-foreground"
const invalidBox =
  "has-[[aria-invalid=true]]:border-foreground has-[[aria-invalid=true]]:ring-1 has-[[aria-invalid=true]]:ring-foreground"

export type InputProps = React.ComponentProps<"input"> & {
  /** An icon or short text before the value, such as a search glyph or "+44". */
  leading?: React.ReactNode
  /** An icon or unit after the value, such as "min". */
  trailing?: React.ReactNode
  /** Classes for the box around the input and its adornments. */
  wrapperClassName?: string
}

export function Input({
  leading,
  trailing,
  className,
  wrapperClassName,
  type = "text",
  ...props
}: InputProps) {
  const control = useControlProps(props)
  return (
    <div
      data-slot="input-box"
      className={cn(
        boxClass,
        invalidBox,
        "flex h-10 w-full min-w-0 items-center gap-2 px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-card has-[:disabled]:opacity-60",
        wrapperClassName
      )}
    >
      {leading ? (
        <span
          data-slot="input-leading"
          className="flex shrink-0 items-center text-sm text-muted-foreground [&_svg]:size-4"
        >
          {leading}
        </span>
      ) : null}
      <input
        data-slot="input"
        type={type}
        className={cn(
          // The box draws the edge; the input keeps the edge colour for tools that read it.
          "h-full w-full min-w-0 flex-1 border-0 border-input bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed sm:text-sm",
          className
        )}
        {...props}
        {...control}
      />
      {trailing ? (
        <span
          data-slot="input-trailing"
          className="flex shrink-0 items-center text-sm text-muted-foreground [&_svg]:size-4"
        >
          {trailing}
        </span>
      ) : null}
    </div>
  )
}

/* Textarea --------------------------------------------------------------- */

export type TextareaProps = React.ComponentProps<"textarea">

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  const control = useControlProps(props)
  return (
    <textarea
      data-slot="textarea"
      rows={rows}
      className={cn(
        boxClass,
        focusRing,
        "block w-full min-w-0 resize-y px-3 py-2 text-base leading-relaxed placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-card disabled:opacity-60 aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground sm:text-sm",
        className
      )}
      {...props}
      {...control}
    />
  )
}

/* Choice row: a control with its own label and description ---------------- */

function ChoiceRow({
  control,
  id,
  label,
  description,
  descriptionId,
  disabled,
  reverse,
  className,
  slot,
}: {
  control: React.ReactNode
  id: string
  label?: React.ReactNode
  description?: React.ReactNode
  descriptionId: string
  disabled?: boolean
  reverse?: boolean
  className?: string
  slot: string
}) {
  if (!label) return <>{control}</>
  return (
    <div
      data-slot={slot}
      data-disabled={disabled || undefined}
      className={cn(
        "flex items-start gap-3 data-[disabled]:opacity-60",
        reverse && "flex-row-reverse justify-between",
        className
      )}
    >
      {control}
      <div className="grid min-w-0 gap-0.5">
        <label htmlFor={id} className="text-sm font-medium text-foreground">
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

type ChoiceProps = {
  /** With a label the control renders as a row: control, label, description. */
  label?: React.ReactNode
  description?: React.ReactNode
  /** Classes for the row (only used with a label). */
  rowClassName?: string
}

/* Checkbox --------------------------------------------------------------- */

export type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root> &
  ChoiceProps

export function Checkbox({
  label,
  description,
  rowClassName,
  className,
  id: idProp,
  ...props
}: CheckboxProps) {
  const auto = React.useId()
  const id = idProp ?? `${auto}-checkbox`
  const descriptionId = `${auto}-description`
  return (
    <ChoiceRow
      slot="checkbox-row"
      id={id}
      label={label}
      description={description}
      descriptionId={descriptionId}
      disabled={props.disabled}
      className={rowClassName}
      control={
        <CheckboxPrimitive.Root
          data-slot="checkbox"
          id={id}
          aria-describedby={label && description ? descriptionId : undefined}
          className={cn(
            focusRing,
            "peer mt-0.5 grid size-[1.125rem] shrink-0 place-items-center rounded-[min(var(--radius-button),0.3125rem)] border border-input bg-background text-primary-foreground disabled:cursor-not-allowed aria-invalid:border-foreground data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary",
            className
          )}
          {...props}
        >
          <CheckboxPrimitive.Indicator className="group grid place-items-center">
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
                className="group-data-[state=indeterminate]:hidden"
                d="m2.5 6.5 2.5 2.5 4.5-5.5"
              />
              <path
                className="hidden group-data-[state=indeterminate]:block"
                d="M2.5 6h7"
              />
            </svg>
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
      }
    />
  )
}

/* RadioGroup ------------------------------------------------------------- */

export type RadioGroupProps = React.ComponentProps<
  typeof RadioGroupPrimitive.Root
>

export function RadioGroup({ className, ...props }: RadioGroupProps) {
  const field = useField()
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      aria-labelledby={props["aria-label"] ? undefined : field?.labelId}
      aria-describedby={field?.describedBy}
      aria-invalid={field?.invalid || undefined}
      disabled={field?.disabled || undefined}
      required={field?.required || undefined}
      className={cn("grid gap-3", className)}
      {...props}
    />
  )
}

export type RadioProps = React.ComponentProps<typeof RadioGroupPrimitive.Item> &
  ChoiceProps

export function Radio({
  label,
  description,
  rowClassName,
  className,
  id: idProp,
  ...props
}: RadioProps) {
  const auto = React.useId()
  const id = idProp ?? `${auto}-radio`
  const descriptionId = `${auto}-description`
  return (
    <ChoiceRow
      slot="radio-row"
      id={id}
      label={label}
      description={description}
      descriptionId={descriptionId}
      disabled={props.disabled}
      className={rowClassName}
      control={
        <RadioGroupPrimitive.Item
          data-slot="radio"
          id={id}
          aria-describedby={label && description ? descriptionId : undefined}
          className={cn(
            focusRing,
            "mt-0.5 grid size-[1.125rem] shrink-0 place-items-center rounded-full border border-input bg-background text-primary-foreground disabled:cursor-not-allowed data-[state=checked]:border-primary data-[state=checked]:bg-primary",
            className
          )}
          {...props}
        >
          <RadioGroupPrimitive.Indicator className="size-1.5 rounded-full bg-current" />
        </RadioGroupPrimitive.Item>
      }
    />
  )
}

/* Switch ----------------------------------------------------------------- */

export type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> &
  ChoiceProps & {
    /** Which side of the label the switch sits on. */
    side?: "start" | "end"
  }

export function Switch({
  label,
  description,
  rowClassName,
  side = "start",
  className,
  id: idProp,
  ...props
}: SwitchProps) {
  const auto = React.useId()
  const id = idProp ?? `${auto}-switch`
  const descriptionId = `${auto}-description`
  return (
    <ChoiceRow
      slot="switch-row"
      id={id}
      label={label}
      description={description}
      descriptionId={descriptionId}
      disabled={props.disabled}
      reverse={side === "end"}
      className={rowClassName}
      control={
        <SwitchPrimitive.Root
          data-slot="switch"
          id={id}
          aria-describedby={label && description ? descriptionId : undefined}
          className={cn(
            focusRing,
            "inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-input bg-input p-0.5 disabled:cursor-not-allowed data-[state=checked]:border-primary data-[state=checked]:bg-primary",
            className
          )}
          {...props}
        >
          <SwitchPrimitive.Thumb className="block size-[1.125rem] rounded-full bg-background transition-transform duration-150 data-[state=checked]:translate-x-4 data-[state=checked]:bg-primary-foreground motion-reduce:transition-none" />
        </SwitchPrimitive.Root>
      }
    />
  )
}
