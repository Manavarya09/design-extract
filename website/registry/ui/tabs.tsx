"use client"

// designlang UI: tabs.
// Built on Radix Tabs (MIT); styling and composition written for the library.
// Three looks: an underlined row, a segmented control ("pills") and a
// vertical list. A tab can carry a count, which inverts when its tab is open.

import * as React from "react"
import { Tabs as TabsPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

export type TabsVariant = "underline" | "pills" | "vertical"

const VariantContext = React.createContext<TabsVariant>("underline")

export type TabsProps = Omit<
  React.ComponentProps<typeof TabsPrimitive.Root>,
  "orientation"
> & {
  /** `vertical` also switches the arrow keys to up and down. */
  variant?: TabsVariant
}

export function Tabs({ variant = "underline", className, ...props }: TabsProps) {
  return (
    <VariantContext.Provider value={variant}>
      <TabsPrimitive.Root
        data-slot="tabs"
        data-variant={variant}
        orientation={variant === "vertical" ? "vertical" : "horizontal"}
        className={cn(
          "min-w-0",
          variant === "vertical" && "flex items-start gap-5 sm:gap-8",
          className
        )}
        {...props}
      />
    </VariantContext.Provider>
  )
}

const lists: Record<TabsVariant, string> = {
  // The hairline is an inset shadow so the open tab's rule can sit on it
  // while the row still scrolls sideways on a narrow screen.
  underline:
    "flex gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-border)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  pills:
    "inline-flex max-w-full gap-1 overflow-x-auto rounded-button border border-border bg-card p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  vertical: "flex shrink-0 flex-col gap-1 border-l border-border",
}

export function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  const variant = React.useContext(VariantContext)
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(lists[variant], className)}
      {...props}
    />
  )
}

const triggerBase =
  "group/tab relative inline-flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-foreground motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0"

const triggers: Record<TabsVariant, string> = {
  underline:
    "h-11 border-b-2 border-transparent px-0.5 focus-visible:-outline-offset-2 data-[state=active]:border-foreground",
  pills:
    "h-8 flex-1 justify-center rounded-button border border-transparent px-3 focus-visible:outline-offset-0 data-[state=active]:border-border data-[state=active]:bg-background data-[state=active]:shadow-sm",
  vertical:
    "-ml-px h-9 justify-between border-l-2 border-transparent pr-2 pl-3.5 text-left focus-visible:outline-offset-2 data-[state=active]:border-foreground",
}

export type TabsTriggerProps = React.ComponentProps<
  typeof TabsPrimitive.Trigger
> & {
  /** A number set after the label: unread notes, open forms and so on. */
  count?: number | string
  icon?: React.ReactNode
}

export function TabsTrigger({
  count,
  icon,
  className,
  children,
  ...props
}: TabsTriggerProps) {
  const variant = React.useContext(VariantContext)
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(triggerBase, triggers[variant], className)}
      {...props}
    >
      <span className="inline-flex items-center gap-2">
        {icon}
        {children}
      </span>
      {count !== undefined ? (
        <span
          data-slot="tabs-count"
          className="inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-border px-1.5 text-[0.6875rem] leading-none font-medium tabular-nums text-muted-foreground group-data-[state=active]/tab:border-foreground group-data-[state=active]/tab:bg-foreground group-data-[state=active]/tab:text-background"
        >
          {count}
        </span>
      ) : null}
    </TabsPrimitive.Trigger>
  )
}

export function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        className
      )}
      {...props}
    />
  )
}
