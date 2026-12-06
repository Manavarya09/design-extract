"use client"

// designlang UI: breadcrumb.
// Built on Radix DropdownMenu and Slot (MIT); styling and composition written for the library.
// A trail of links in an ordered list with drawn separators and the current
// page marked. A long trail folds its middle into a "more" button that opens
// a menu of the hidden pages. Compose the parts, or hand `BreadcrumbTrail` a
// list and let it fold the middle for you.

import * as React from "react"
import { DropdownMenu, Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function Breadcrumb({
  "aria-label": label = "Breadcrumb",
  className,
  ...props
}: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="breadcrumb"
      aria-label={label}
      className={cn("min-w-0", className)}
      {...props}
    />
  )
}

export function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn("inline-flex min-w-0 items-center gap-1.5", className)}
      {...props}
    />
  )
}

export type BreadcrumbLinkProps = React.ComponentProps<"a"> & {
  /** Renders the child (a router link, say) with the link's look. */
  asChild?: boolean
}

export function BreadcrumbLink({ asChild, className, ...props }: BreadcrumbLinkProps) {
  const Comp = asChild ? Slot.Root : "a"
  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn(
        "inline-flex min-w-0 items-center gap-1.5 rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0",
        focus,
        className
      )}
      {...props}
    />
  )
}

export function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn("truncate font-medium text-foreground", className)}
      {...props}
    />
  )
}

export type BreadcrumbSeparatorProps = React.ComponentProps<"li"> & {
  mark?: "chevron" | "slash"
}

export function BreadcrumbSeparator({
  mark = "chevron",
  className,
  children,
  ...props
}: BreadcrumbSeparatorProps) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn("inline-flex text-muted-foreground", className)}
      {...props}
    >
      {children ?? (
        <svg
          viewBox="0 0 16 16"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={mark === "slash" ? "M10 2.5 6 13.5" : "m6 3.5 4.5 4.5L6 12.5"} />
        </svg>
      )}
    </li>
  )
}

export type BreadcrumbCrumb = {
  label: string
  href: string
  icon?: React.ReactNode
}

const rowLook =
  "flex h-8 cursor-pointer items-center gap-2 rounded-button px-2.5 text-sm text-popover-foreground outline-none select-none"

/** The menu's surface on its own, so it can also be shown as a still picture. */
export function BreadcrumbMenuPanel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="breadcrumb-menu"
      className={cn(
        "min-w-44 rounded-card border border-border bg-popover p-1 text-popover-foreground shadow-xl",
        className
      )}
      {...props}
    />
  )
}

/** One row of the menu as plain markup, for a still picture of the open menu. */
export function BreadcrumbMenuRow({
  highlighted,
  className,
  ...props
}: React.ComponentProps<"div"> & { highlighted?: boolean }) {
  return (
    <div
      className={cn(rowLook, highlighted && "bg-foreground text-background", className)}
      {...props}
    />
  )
}

export type BreadcrumbCollapsedProps = {
  /** The pages folded away, nearest the root first. */
  items: BreadcrumbCrumb[]
  /** What the button is called. */
  label?: string
  className?: string
}

/** The folded middle of a long trail: a button that opens a menu of links. */
export function BreadcrumbCollapsed({
  items,
  label,
  className,
}: BreadcrumbCollapsedProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        data-slot="breadcrumb-collapsed"
        aria-label={label ?? `Show ${items.length} more pages`}
        className={cn(
          "inline-flex h-6 w-8 cursor-pointer items-center justify-center rounded-button border border-input bg-background text-foreground hover:bg-card data-[state=open]:border-foreground data-[state=open]:bg-foreground data-[state=open]:text-background",
          focus,
          className
        )}
      >
        <Dots />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={6} asChild>
          <BreadcrumbMenuPanel className="z-50 data-[state=open]:motion-safe:animate-pack-rise">
            {items.map((item) => (
              <DropdownMenu.Item key={item.href} asChild>
                <a
                  href={item.href}
                  className={cn(
                    rowLook,
                    "data-[highlighted]:bg-foreground data-[highlighted]:text-background [&_svg]:size-4"
                  )}
                >
                  {item.icon}
                  {item.label}
                </a>
              </DropdownMenu.Item>
            ))}
          </BreadcrumbMenuPanel>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function Dots() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
      <circle cx="3.5" cy="8" r="1.15" />
      <circle cx="8" cy="8" r="1.15" />
      <circle cx="12.5" cy="8" r="1.15" />
    </svg>
  )
}

export type BreadcrumbTrailProps = Omit<React.ComponentProps<"nav">, "children"> & {
  /** Root first; the last one is the current page. */
  items: BreadcrumbCrumb[]
  /** The most crumbs to show before the middle folds. At least 2. */
  max?: number
  mark?: "chevron" | "slash"
}

/** A whole trail from a list. Past `max` crumbs, the middle becomes a menu. */
export function BreadcrumbTrail({
  items,
  max = 4,
  mark,
  ...props
}: BreadcrumbTrailProps) {
  const fold = items.length > Math.max(2, max)
  const tail = Math.max(2, max) - 1
  const hidden = fold ? items.slice(1, items.length - tail) : []
  const shown = fold ? [items[0], ...items.slice(items.length - tail)] : items
  return (
    <Breadcrumb {...props}>
      <BreadcrumbList>
        {shown.map((item, index) => {
          const last = index === shown.length - 1
          return (
            <React.Fragment key={item.href}>
              <BreadcrumbItem>
                {last ? (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink href={item.href}>
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {last ? null : <BreadcrumbSeparator mark={mark} />}
              {fold && index === 0 ? (
                <>
                  <BreadcrumbItem>
                    <BreadcrumbCollapsed items={hidden} />
                  </BreadcrumbItem>
                  <BreadcrumbSeparator mark={mark} />
                </>
              ) : null}
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
