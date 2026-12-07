"use client"

// designlang UI: dropdown menu.
// Built on Radix DropdownMenu (MIT); styling and composition written for the library.
// Items with icons and shortcut hints, labels, separators, checkbox items, a
// radio group, submenus and a danger item marked by weight, not colour. The
// active item is inverted. Inside `DropdownMenuPanel` the same parts render
// as plain markup: a still picture of the open menu.

import * as React from "react"
import { DropdownMenu as MenuPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// True inside a live menu (<DropdownMenuContent> or a sub-content).
const InMenu = React.createContext(false)
// The chosen value of a radio group drawn in a still panel.
const StillRadio = React.createContext<string | undefined>(undefined)

const surface =
  "min-w-56 rounded-card border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none"

const row =
  "group/item relative flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-button px-2.5 py-1.5 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-foreground data-[highlighted]:text-background [&_svg]:size-4 [&_svg]:shrink-0"

const rise = "data-[state=open]:motion-safe:animate-pack-rise [animation-duration:180ms]"

const check = (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
)
const chevron = (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="ml-auto">
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
)

export const DropdownMenu = MenuPrimitive.Root
export const DropdownMenuTrigger = MenuPrimitive.Trigger
export const DropdownMenuGroup = MenuPrimitive.Group

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  align = "start",
  collisionPadding = 8,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        align={align}
        collisionPadding={collisionPadding}
        className={cn(
          surface,
          "z-50 max-h-(--radix-dropdown-menu-content-available-height) max-w-[calc(100vw-1rem)] overflow-y-auto",
          rise,
          className
        )}
        {...props}
      >
        <InMenu.Provider value={true}>{children}</InMenu.Provider>
      </MenuPrimitive.Content>
    </MenuPrimitive.Portal>
  )
}

/** The menu's surface as plain markup. Put the same parts inside it to draw an open menu that does nothing. */
export function DropdownMenuPanel({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="dropdown-menu-panel" className={cn(surface, className)} {...props}>
      <InMenu.Provider value={false}>{children}</InMenu.Provider>
    </div>
  )
}

type RowExtras = {
  /** A 16px drawing before the label. */
  icon?: React.ReactNode
  /** Keys shown at the right, such as "⌘K". A hint only: bind the key yourself. */
  shortcut?: string
  /** In a still panel, draw this row as the active one. */
  highlighted?: boolean
}

function Shortcut({ children }: { children: React.ReactNode }) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className="ml-auto pl-6 text-xs font-normal tracking-wide tabular-nums text-muted-foreground group-data-[highlighted]/item:text-background"
    >
      {children}
    </span>
  )
}

export type DropdownMenuItemProps = React.ComponentProps<typeof MenuPrimitive.Item> &
  RowExtras & {
    /** For actions that cannot be undone. Set heavier, with a rule above it; word it plainly. */
    danger?: boolean
  }

export function DropdownMenuItem({
  icon,
  shortcut,
  danger = false,
  highlighted,
  className,
  children,
  ...props
}: DropdownMenuItemProps) {
  const live = React.useContext(InMenu)
  const classes = cn(row, danger && "font-semibold", className)
  const inner = (
    <>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? <Shortcut>{shortcut}</Shortcut> : null}
    </>
  )
  if (!live) {
    return (
      <div
        data-slot="dropdown-menu-item"
        data-danger={danger || undefined}
        data-highlighted={highlighted ? "" : undefined}
        className={classes}
      >
        {inner}
      </div>
    )
  }
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-danger={danger || undefined}
      className={classes}
      {...props}
    >
      {inner}
    </MenuPrimitive.Item>
  )
}

export type DropdownMenuCheckboxItemProps = React.ComponentProps<typeof MenuPrimitive.CheckboxItem> &
  Omit<RowExtras, "icon">

export function DropdownMenuCheckboxItem({
  shortcut,
  highlighted,
  checked,
  className,
  children,
  ...props
}: DropdownMenuCheckboxItemProps) {
  const live = React.useContext(InMenu)
  const inner = (
    <>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? <Shortcut>{shortcut}</Shortcut> : null}
    </>
  )
  if (!live) {
    return (
      <div
        data-slot="dropdown-menu-checkbox-item"
        data-highlighted={highlighted ? "" : undefined}
        className={cn(row, className)}
      >
        <span className="grid size-4 shrink-0 place-items-center">{checked === true ? check : null}</span>
        {inner}
      </div>
    )
  }
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      checked={checked}
      className={cn(row, className)}
      {...props}
    >
      <span className="grid size-4 shrink-0 place-items-center">
        <MenuPrimitive.ItemIndicator className="grid place-items-center">{check}</MenuPrimitive.ItemIndicator>
      </span>
      {inner}
    </MenuPrimitive.CheckboxItem>
  )
}

export function DropdownMenuRadioGroup({
  value,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.RadioGroup>) {
  const live = React.useContext(InMenu)
  if (!live) {
    return (
      <div data-slot="dropdown-menu-radio-group">
        <StillRadio.Provider value={value}>{children}</StillRadio.Provider>
      </div>
    )
  }
  return (
    <MenuPrimitive.RadioGroup data-slot="dropdown-menu-radio-group" value={value} {...props}>
      {children}
    </MenuPrimitive.RadioGroup>
  )
}

export type DropdownMenuRadioItemProps = React.ComponentProps<typeof MenuPrimitive.RadioItem> &
  Omit<RowExtras, "icon">

export function DropdownMenuRadioItem({
  shortcut,
  highlighted,
  value,
  className,
  children,
  ...props
}: DropdownMenuRadioItemProps) {
  const live = React.useContext(InMenu)
  const chosen = React.useContext(StillRadio)
  const dot = <span className="size-1.5 rounded-full bg-current" />
  const inner = (
    <>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? <Shortcut>{shortcut}</Shortcut> : null}
    </>
  )
  if (!live) {
    return (
      <div
        data-slot="dropdown-menu-radio-item"
        data-highlighted={highlighted ? "" : undefined}
        className={cn(row, className)}
      >
        <span className="grid size-4 shrink-0 place-items-center">{chosen === value ? dot : null}</span>
        {inner}
      </div>
    )
  }
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      value={value}
      className={cn(row, className)}
      {...props}
    >
      <span className="grid size-4 shrink-0 place-items-center">
        <MenuPrimitive.ItemIndicator className="grid place-items-center">{dot}</MenuPrimitive.ItemIndicator>
      </span>
      {inner}
    </MenuPrimitive.RadioItem>
  )
}

export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<"div">) {
  const live = React.useContext(InMenu)
  const Comp = live ? MenuPrimitive.Label : "div"
  return (
    <Comp
      data-slot="dropdown-menu-label"
      className={cn("px-2.5 pb-1 pt-1.5 text-xs font-medium text-muted-foreground", className)}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<"div">) {
  const live = React.useContext(InMenu)
  const Comp = live ? MenuPrimitive.Separator : "div"
  return (
    <Comp
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1.5 my-1.5 h-px bg-border", className)}
      {...props}
    />
  )
}

/** A submenu. In a still panel only its trigger row is drawn. */
export function DropdownMenuSub({ children, ...props }: React.ComponentProps<typeof MenuPrimitive.Sub>) {
  const live = React.useContext(InMenu)
  if (!live) return <>{children}</>
  return <MenuPrimitive.Sub {...props}>{children}</MenuPrimitive.Sub>
}

export type DropdownMenuSubTriggerProps = React.ComponentProps<typeof MenuPrimitive.SubTrigger> &
  Pick<RowExtras, "icon" | "highlighted">

export function DropdownMenuSubTrigger({
  icon,
  highlighted,
  className,
  children,
  ...props
}: DropdownMenuSubTriggerProps) {
  const live = React.useContext(InMenu)
  const inner = (
    <>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {chevron}
    </>
  )
  if (!live) {
    return (
      <div
        data-slot="dropdown-menu-sub-trigger"
        data-highlighted={highlighted ? "" : undefined}
        className={cn(row, className)}
      >
        {inner}
      </div>
    )
  }
  return (
    <MenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      className={cn(row, "data-[state=open]:bg-foreground data-[state=open]:text-background", className)}
      {...props}
    >
      {inner}
    </MenuPrimitive.SubTrigger>
  )
}

export function DropdownMenuSubContent({
  className,
  sideOffset = 8,
  alignOffset = -6,
  collisionPadding = 8,
  children,
  ...props
}: React.ComponentProps<typeof MenuPrimitive.SubContent>) {
  const live = React.useContext(InMenu)
  if (!live) return null
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.SubContent
        data-slot="dropdown-menu-sub-content"
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        collisionPadding={collisionPadding}
        className={cn(surface, "z-50 min-w-44", rise, className)}
        {...props}
      >
        {children}
      </MenuPrimitive.SubContent>
    </MenuPrimitive.Portal>
  )
}
