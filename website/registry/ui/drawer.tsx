"use client"

// designlang UI: drawer.
// Built on Radix Dialog (MIT); styling and composition written for the library.
// A sheet that sits against the right edge from `sm` up and rises from the
// bottom on a phone. The header and footer stay put while the body scrolls.
// `DrawerPanel` and its parts also render alone, as a still picture.

import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// True inside <DrawerContent>, where the parts are the Radix elements.
const InDrawer = React.createContext(false)

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export const Drawer = DialogPrimitive.Root
export const DrawerTrigger = DialogPrimitive.Trigger
export const DrawerClose = DialogPrimitive.Close

export type DrawerPanelProps = React.ComponentProps<"div"> & {
  closeLabel?: string
}

/** The sheet: a column of header, body and footer. Give it a height when you use it alone. */
export function DrawerPanel({
  closeLabel = "Close",
  className,
  children,
  ...props
}: DrawerPanelProps) {
  const live = React.useContext(InDrawer)
  const closeClass = cn(
    "absolute right-3 top-3 grid size-8 place-items-center rounded-button text-muted-foreground hover:bg-background hover:text-foreground",
    focus
  )
  const cross = (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  )
  return (
    <div
      data-slot="drawer-panel"
      className={cn(
        "relative flex w-full flex-col overflow-hidden rounded-card border border-border bg-popover text-popover-foreground shadow-xl outline-none",
        className
      )}
      {...props}
    >
      {children}
      {live ? (
        <DialogPrimitive.Close data-slot="drawer-close" aria-label={closeLabel} className={closeClass}>
          {cross}
        </DialogPrimitive.Close>
      ) : (
        <button type="button" data-slot="drawer-close" aria-label={closeLabel} className={closeClass}>
          {cross}
        </button>
      )}
    </div>
  )
}

export type DrawerContentProps = Omit<
  React.ComponentProps<typeof DialogPrimitive.Content>,
  "asChild"
> &
  Pick<DrawerPanelProps, "closeLabel">

/** Portal, dimmed page and the sheet in its place: bottom of a phone, right edge of anything wider. */
export function DrawerContent({ closeLabel, className, children, ...props }: DrawerContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="drawer-overlay"
        className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
      />
      <InDrawer.Provider value={true}>
        <DialogPrimitive.Content asChild {...props}>
          <DrawerPanel
            closeLabel={closeLabel}
            className={cn(
              "fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] rounded-b-none border-x-0 border-b-0 data-[state=open]:motion-safe:animate-pack-rise [animation-duration:280ms]",
              "sm:inset-x-auto sm:inset-y-3 sm:right-3 sm:max-h-none sm:w-[26rem] sm:rounded-b-card sm:border",
              className
            )}
          >
            {children}
          </DrawerPanel>
        </DialogPrimitive.Content>
      </InDrawer.Provider>
    </DialogPrimitive.Portal>
  )
}

export function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-header"
      className={cn("shrink-0 border-b border-border py-5 pl-5 pr-12 sm:pl-6", className)}
      {...props}
    />
  )
}

export function DrawerTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const live = React.useContext(InDrawer)
  const Comp = live ? DialogPrimitive.Title : "h2"
  return (
    <Comp
      data-slot="drawer-title"
      className={cn("text-lg leading-snug font-pack-heading tracking-tight", className)}
      {...props}
    />
  )
}

export function DrawerDescription({ className, ...props }: React.ComponentProps<"p">) {
  const live = React.useContext(InDrawer)
  const Comp = live ? DialogPrimitive.Description : "p"
  return (
    <Comp
      data-slot="drawer-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

/** The part that scrolls. */
export function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-body"
      className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 text-sm sm:px-6", className)}
      {...props}
    />
  )
}

/** Stays at the bottom of the sheet however long the body is. */
export function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn(
        "flex shrink-0 flex-wrap items-center gap-2 border-t border-border bg-background px-5 py-4 text-foreground sm:px-6",
        className
      )}
      {...props}
    />
  )
}
