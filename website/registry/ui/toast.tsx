"use client"

// designlang UI: toast.
// Built on Radix Toast (MIT); styling and composition written for the library.
// Short messages that stack in a corner and leave on their own. Put one
// <Toaster /> in the app and call toast() from anywhere. Three kinds, told
// apart by icon and wording rather than colour: plain, success and problem.
// `ToastCard` is one message as plain markup, for a still picture.

import * as React from "react"
import { Toast as ToastPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

export type ToastVariant = "plain" | "success" | "problem"

export type ToastOptions = {
  title: React.ReactNode
  description?: React.ReactNode
  variant?: ToastVariant
  /** One button, such as Undo. `altText` says how else to do it, for screen readers. */
  action?: { label: string; onClick: () => void; altText?: string }
  /** Milliseconds on screen. Problems stay twice as long unless you set this. */
  duration?: number
}

type ToastEntry = ToastOptions & { id: string }

// A small store outside React, so toast() works from event handlers,
// effects and plain modules alike.
const LIMIT = 4
let entries: ToastEntry[] = []
let count = 0
const listeners = new Set<() => void>()
const emit = (next: ToastEntry[]) => {
  entries = next
  listeners.forEach((listener) => listener())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const none: ToastEntry[] = []

/** Show a message. Returns its id, which `toast.dismiss` takes. */
export function toast(options: ToastOptions) {
  count += 1
  const id = `toast-${count}`
  emit([...entries, { ...options, id }].slice(-LIMIT))
  return id
}
/** Close one message, or all of them. */
toast.dismiss = (id?: string) => {
  emit(id === undefined ? [] : entries.filter((entry) => entry.id !== id))
}

/** The current messages plus `toast` and `dismiss`, for components that want to read the stack. */
export function useToast() {
  const toasts = React.useSyncExternalStore(subscribe, () => entries, () => none)
  return { toasts, toast, dismiss: toast.dismiss }
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const surface =
  "relative flex w-full items-start gap-3 rounded-card border bg-popover py-3.5 pl-4 pr-11 text-popover-foreground shadow-xl"
const edges = {
  plain: "border-border",
  success: "border-border",
  problem: "border-foreground",
}
const actionClass = cn(
  "mt-2.5 inline-flex h-8 items-center rounded-button border border-input bg-background px-3 text-[0.8125rem] font-medium text-foreground hover:border-foreground",
  focus
)
const closeClass = cn(
  "absolute right-2 top-2 grid size-8 place-items-center rounded-button text-muted-foreground hover:bg-background hover:text-foreground",
  focus
)

const svg = {
  "aria-hidden": true,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

function Mark({ variant }: { variant: ToastVariant }) {
  if (variant === "success") {
    return (
      <span data-slot="toast-icon" className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
        <svg {...svg} className="size-3">
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      </span>
    )
  }
  if (variant === "problem") {
    return (
      <span data-slot="toast-icon" className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-foreground text-background">
        <svg {...svg} className="size-3">
          <path d="M8 3.5v5.5M8 12.25v.25" />
        </svg>
      </span>
    )
  }
  return (
    <span data-slot="toast-icon" className="mt-px grid size-5 shrink-0 place-items-center rounded-full border border-input text-foreground">
      <svg {...svg} className="size-3">
        <path d="M8 7.5v4.5M8 4v.25" />
      </svg>
    </span>
  )
}

const cross = (
  <svg {...svg} strokeWidth={1.5} className="size-4">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
)

export type ToastCardProps = Omit<React.ComponentProps<"div">, "title"> &
  Pick<ToastOptions, "title" | "description" | "variant"> & {
    /** The label of the action button, if there is one. */
    actionLabel?: string
    closeLabel?: string
  }

/** One message as plain markup: a picture of a toast. Nothing here announces itself or times out. */
export function ToastCard({
  title,
  description,
  variant = "plain",
  actionLabel,
  closeLabel = "Dismiss",
  className,
  ...props
}: ToastCardProps) {
  return (
    <div data-slot="toast" data-variant={variant} className={cn(surface, edges[variant], className)} {...props}>
      <Mark variant={variant} />
      <div className="min-w-0 flex-1 text-sm">
        <p className={variant === "problem" ? "font-semibold" : "font-medium"}>{title}</p>
        {description ? <p className="mt-0.5 leading-relaxed text-muted-foreground text-pretty">{description}</p> : null}
        {actionLabel ? (
          <button type="button" className={actionClass}>
            {actionLabel}
          </button>
        ) : null}
      </div>
      <button type="button" aria-label={closeLabel} className={closeClass}>
        {cross}
      </button>
    </div>
  )
}

export type ToasterProps = {
  /** What screen readers call each message and the stack. */
  label?: string
  closeLabel?: string
  /** Default time on screen, in milliseconds. */
  duration?: number
  className?: string
}

/** Renders the stack, bottom right from `sm` up and along the bottom of a phone. One per app. */
export function Toaster({
  label = "Notification",
  closeLabel = "Dismiss",
  duration = 5000,
  className,
}: ToasterProps) {
  const { toasts } = useToast()
  return (
    <ToastPrimitive.Provider label={label} duration={duration} swipeDirection="right">
      {toasts.map(({ id, title, description, variant = "plain", action, duration: own }) => (
        <ToastPrimitive.Root
          key={id}
          // A problem interrupts a screen reader; the others wait their turn.
          type={variant === "problem" ? "foreground" : "background"}
          duration={own ?? (variant === "problem" ? duration * 2 : duration)}
          onOpenChange={(next) => {
            if (!next) toast.dismiss(id)
          }}
          data-slot="toast"
          data-variant={variant}
          className={cn(
            surface,
            edges[variant],
            "pointer-events-auto data-[state=open]:motion-safe:animate-pack-rise [animation-duration:260ms] data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-(--radix-toast-swipe-end-x) data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)"
          )}
        >
          <Mark variant={variant} />
          <div className="min-w-0 flex-1 text-sm">
            <ToastPrimitive.Title className={variant === "problem" ? "font-semibold" : "font-medium"}>
              {title}
            </ToastPrimitive.Title>
            {description ? (
              <ToastPrimitive.Description className="mt-0.5 leading-relaxed text-muted-foreground text-pretty">
                {description}
              </ToastPrimitive.Description>
            ) : null}
            {action ? (
              <ToastPrimitive.Action
                altText={action.altText ?? action.label}
                onClick={action.onClick}
                className={actionClass}
              >
                {action.label}
              </ToastPrimitive.Action>
            ) : null}
          </div>
          <ToastPrimitive.Close aria-label={closeLabel} className={closeClass}>
            {cross}
          </ToastPrimitive.Close>
        </ToastPrimitive.Root>
      ))}
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        // Closing a message with the mouse leaves focus on the stack, which
        // holds the other timers. Let them run again once the pointer leaves.
        onPointerLeave={(event) => {
          if (document.activeElement === event.currentTarget) event.currentTarget.blur()
        }}
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 z-[60] m-0 flex list-none flex-col gap-2.5 p-4 outline-none sm:left-auto sm:w-[25rem] sm:p-6",
          className
        )}
      />
    </ToastPrimitive.Provider>
  )
}
