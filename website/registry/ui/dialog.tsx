"use client"

// designlang UI: dialog.
// Built on Radix Dialog (MIT); styling and composition written for the library.
// A centred panel over a dimmed page, in three widths, with a header (optional
// icon tile), a scrolling body and a footer strip. `DialogPanel` and its parts
// also render on their own, outside a dialog, as a still picture of the panel.

import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

// True inside <DialogContent>. The parts use it to pick the Radix element
// (which names the dialog for screen readers) or a plain one.
const InDialog = React.createContext(false)

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const widths = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
}

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

export type DialogPanelProps = React.ComponentProps<"div"> & {
  size?: keyof typeof widths
  /** Hide the corner close button, for a dialog that must be answered. */
  hideClose?: boolean
  closeLabel?: string
}

/** The panel itself. Inside <DialogContent> it is the dialog; alone it is a picture of one. */
export function DialogPanel({
  size = "md",
  hideClose = false,
  closeLabel = "Close",
  className,
  children,
  ...props
}: DialogPanelProps) {
  const live = React.useContext(InDialog)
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
      data-slot="dialog-panel"
      data-size={size}
      className={cn(
        "relative flex w-full flex-col overflow-hidden rounded-card border border-border bg-popover text-popover-foreground shadow-xl outline-none",
        widths[size],
        className
      )}
      {...props}
    >
      {children}
      {hideClose ? null : live ? (
        <DialogPrimitive.Close data-slot="dialog-close" aria-label={closeLabel} className={closeClass}>
          {cross}
        </DialogPrimitive.Close>
      ) : (
        <button type="button" data-slot="dialog-close" aria-label={closeLabel} className={closeClass}>
          {cross}
        </button>
      )}
    </div>
  )
}

export type DialogContentProps = Omit<
  React.ComponentProps<typeof DialogPrimitive.Content>,
  "asChild"
> &
  Pick<DialogPanelProps, "size" | "hideClose" | "closeLabel">

/** Portal, dimmed page and the panel. The page behind scrolls with the overlay if the panel is taller than the screen. */
export function DialogContent({
  size,
  hideClose,
  closeLabel,
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-background/80 p-4 backdrop-blur-sm sm:p-6"
      >
        <InDialog.Provider value={true}>
          <DialogPrimitive.Content asChild {...props}>
            <DialogPanel
              size={size}
              hideClose={hideClose}
              closeLabel={closeLabel}
              className={cn(
                "data-[state=open]:motion-safe:animate-pack-rise [animation-duration:240ms]",
                className
              )}
            >
              {children}
            </DialogPanel>
          </DialogPrimitive.Content>
        </InDialog.Provider>
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  )
}

export type DialogHeaderProps = React.ComponentProps<"div"> & {
  /** A small drawing set in a tile beside the title. */
  icon?: React.ReactNode
}

export function DialogHeader({ icon, className, children, ...props }: DialogHeaderProps) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex items-start gap-4 px-5 pb-1 pl-5 pr-12 pt-5 sm:pl-6 sm:pt-6", className)}
      {...props}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-button border border-border bg-background text-foreground [&_svg]:size-5"
        >
          {icon}
        </span>
      ) : null}
      <div className="grid min-w-0 gap-1">{children}</div>
    </div>
  )
}

export function DialogTitle({ className, ...props }: React.ComponentProps<"h2">) {
  const live = React.useContext(InDialog)
  const Comp = live ? DialogPrimitive.Title : "h2"
  return (
    <Comp
      data-slot="dialog-title"
      className={cn("text-lg leading-snug font-pack-heading tracking-tight text-balance", className)}
      {...props}
    />
  )
}

export function DialogDescription({ className, ...props }: React.ComponentProps<"p">) {
  const live = React.useContext(InDialog)
  const Comp = live ? DialogPrimitive.Description : "p"
  return (
    <Comp
      data-slot="dialog-description"
      className={cn("text-sm leading-relaxed text-muted-foreground text-pretty", className)}
      {...props}
    />
  )
}

export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("px-5 py-5 text-sm sm:px-6", className)}
      {...props}
    />
  )
}

/** A strip along the bottom: actions stack on a phone and sit at the right from `sm` up. */
export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 border-t border-border bg-background px-5 py-4 text-foreground sm:flex-row sm:items-center sm:justify-end sm:px-6",
        className
      )}
      {...props}
    />
  )
}
