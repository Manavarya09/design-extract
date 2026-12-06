"use client"

// designlang UI: select.
// Built on Radix Select (MIT); styling and composition written for the library.
// A trigger that opens a list of options: groups with labels, a check on the
// chosen item and an optional description line under each option. The list's
// look is also exported as plain markup (SelectPanel, SelectOptionView) so it
// can be drawn without the trigger.

import * as React from "react"
import { Select as SelectPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

const sizes = {
  sm: "h-8 px-2.5 text-[0.8125rem]",
  md: "h-10 px-3 text-sm",
}

const panelClass =
  "overflow-hidden rounded-card border border-border bg-popover text-popover-foreground shadow-xl"
const labelClass = "px-2.5 pt-2 pb-1 text-xs font-medium text-muted-foreground"
const separatorClass = "mx-2.5 my-1 h-px bg-border"
// The highlighted row is inverted, so it reads on any brand's panel colour.
const optionClass =
  "group relative grid cursor-default grid-cols-[1rem_minmax(0,1fr)] items-start gap-x-2 rounded-[min(var(--radius-button),0.5rem)] px-2.5 py-2 text-sm text-popover-foreground outline-none select-none data-[disabled]:opacity-50 data-[highlighted]:bg-foreground data-[highlighted]:text-background"
const descriptionClass =
  "col-start-2 text-[0.8125rem] text-muted-foreground group-data-[highlighted]:text-background"

function CheckMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mt-0.5 size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  )
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0 text-muted-foreground"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" />
    </svg>
  )
}

/* Select ----------------------------------------------------------------- */

type RootProps = React.ComponentProps<typeof SelectPrimitive.Root>

export type SelectProps = Omit<RootProps, "children"> & {
  /** SelectItem, SelectGroup and SelectSeparator elements. */
  children: React.ReactNode
  placeholder?: string
  size?: keyof typeof sizes
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  /** Classes for the trigger. */
  className?: string
  /** Classes for the open list. */
  contentClassName?: string
}

// The chosen item's label, read from the children so the trigger shows it in
// server-rendered HTML too (Radix fills it in only after the page loads).
function findLabel(children: React.ReactNode, value: string): React.ReactNode {
  let found: React.ReactNode = undefined
  React.Children.forEach(children, (child) => {
    if (found !== undefined || !React.isValidElement(child)) return
    const props = child.props as { value?: string; children?: React.ReactNode }
    if (child.type === SelectItem && props.value === value) found = props.children
    else if (child.type !== SelectItem && props.children) found = findLabel(props.children, value)
  })
  return found
}

export function Select({
  children,
  placeholder = "Choose",
  size = "md",
  id,
  className,
  contentClassName,
  value: valueProp,
  defaultValue,
  onValueChange,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  ...props
}: SelectProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const value = valueProp ?? inner
  const label = value ? findLabel(children, value) : undefined

  return (
    <SelectPrimitive.Root
      value={value}
      onValueChange={(next) => {
        setInner(next)
        onValueChange?.(next)
      }}
      {...props}
    >
      <SelectPrimitive.Trigger
        data-slot="select-trigger"
        id={id}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledby}
        aria-describedby={ariaDescribedby}
        aria-invalid={ariaInvalid || undefined}
        className={cn(
          "flex w-full min-w-0 items-center justify-between gap-2 rounded-button border border-input bg-background text-left text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-card disabled:opacity-60 aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground data-[placeholder]:text-muted-foreground data-[state=open]:border-foreground",
          sizes[size],
          className
        )}
      >
        <span className="min-w-0 truncate">
          <SelectPrimitive.Value placeholder={placeholder}>
            {label}
          </SelectPrimitive.Value>
        </span>
        <SelectPrimitive.Icon asChild>
          <Chevron />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          data-slot="select-content"
          position="popper"
          sideOffset={6}
          className={cn(
            panelClass,
            "z-50 max-h-[min(24rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] min-w-56 max-w-[calc(100vw-1.5rem)] data-[state=open]:motion-safe:animate-pack-rise data-[state=open]:motion-safe:[animation-duration:160ms]",
            contentClassName
          )}
        >
          <SelectPrimitive.Viewport className="p-1">
            {children}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export type SelectItemProps = Omit<
  React.ComponentProps<typeof SelectPrimitive.Item>,
  "children"
> & {
  /** The option's label; also what the trigger shows once chosen. */
  children: React.ReactNode
  /** A second, quieter line under the label. */
  description?: React.ReactNode
}

export function SelectItem({
  children,
  description,
  className,
  ...props
}: SelectItemProps) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(optionClass, className)}
      {...props}
    >
      <span className="row-span-2 size-4">
        <SelectPrimitive.ItemIndicator>
          <CheckMark />
        </SelectPrimitive.ItemIndicator>
      </span>
      <span className="font-medium">
        <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      </span>
      {description ? (
        <span className={descriptionClass}>{description}</span>
      ) : null}
    </SelectPrimitive.Item>
  )
}

export type SelectGroupProps = React.ComponentProps<
  typeof SelectPrimitive.Group
> & { label: React.ReactNode }

export function SelectGroup({ label, children, ...props }: SelectGroupProps) {
  return (
    <SelectPrimitive.Group data-slot="select-group" {...props}>
      <SelectPrimitive.Label className={labelClass}>{label}</SelectPrimitive.Label>
      {children}
    </SelectPrimitive.Group>
  )
}

export function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn(separatorClass, className)}
      {...props}
    />
  )
}

/* The list as plain markup ------------------------------------------------ */
// For drawing the open list where nothing needs to work: documentation, a
// screenshot, a design review. Same classes as the working list.

export function SelectPanel({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div data-slot="select-panel" className={cn(panelClass, className)} {...props}>
      <div className="p-1">{children}</div>
    </div>
  )
}

export function SelectLabelView({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn(labelClass, className)} {...props} />
}

export function SelectSeparatorView({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn(separatorClass, className)} {...props} />
}

export type SelectOptionViewProps = React.ComponentProps<"div"> & {
  selected?: boolean
  highlighted?: boolean
  disabled?: boolean
  description?: React.ReactNode
}

export function SelectOptionView({
  selected = false,
  highlighted = false,
  disabled = false,
  description,
  className,
  children,
  ...props
}: SelectOptionViewProps) {
  return (
    <div
      data-slot="select-option-view"
      data-highlighted={highlighted ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-state={selected ? "checked" : "unchecked"}
      className={cn(optionClass, className)}
      {...props}
    >
      <span className="row-span-2 size-4">{selected ? <CheckMark /> : null}</span>
      <span className="font-medium">{children}</span>
      {description ? (
        <span className={descriptionClass}>{description}</span>
      ) : null}
    </div>
  )
}
