"use client"

// designlang UI: unsaved changes bar.
// Written for the library; no third-party code. Three parts that work
// together or alone: useUnsavedChanges, a small form-state hook that knows
// which fields differ from what is stored (putting a field back lowers the
// count); UnsavedMark, the dot beside a changed field's label, with words for
// screen readers; and UnsavedChangesBar, a bar that sticks to the bottom
// while there are changes, with Discard and Save, a saving state, a "Saved"
// moment and a retry message if saving fails. useLeaveWarning asks the
// browser to warn before the page is closed with changes still unsaved.

import * as React from "react"

import { cn } from "@/lib/utils"

/* ------------------------------------------------------------ the state */

// Equal for form purposes: same value, or arrays and plain objects with the same contents.
function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => same(item, b[i]))
  if (a && b && typeof a === "object" && typeof b === "object") {
    const ka = Object.keys(a as object)
    const kb = Object.keys(b as object)
    return ka.length === kb.length && ka.every((k) => same((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  }
  return false
}

export type UnsavedChanges<T extends Record<string, unknown>> = {
  /** What the form shows now. */
  values: T
  /** What is stored. */
  saved: T
  set: <K extends keyof T>(key: K, value: T[K]) => void
  /** The fields that differ from what is stored, in the order of `saved`. */
  changed: (keyof T)[]
  count: number
  isChanged: (key: keyof T) => boolean
  /** Puts every field back to what is stored. */
  discard: () => void
  /** Treats these values (or the current ones) as stored. Call it after a save succeeds, with what was sent. */
  commit: (next?: T) => void
}

export function useUnsavedChanges<T extends Record<string, unknown>>(
  saved: T,
  options: { initialValues?: T; isEqual?: (a: unknown, b: unknown) => boolean } = {}
): UnsavedChanges<T> {
  const equal = options.isEqual ?? same
  const [stored, setStored] = React.useState(saved)
  const [values, setValues] = React.useState(options.initialValues ?? saved)
  const changed = (Object.keys(stored) as (keyof T)[]).filter((key) => !equal(values[key], stored[key]))
  return {
    values,
    saved: stored,
    set: (key, value) => setValues((current) => ({ ...current, [key]: value })),
    changed,
    count: changed.length,
    isChanged: (key) => changed.includes(key),
    discard: () => setValues(stored),
    // Only what is stored moves, so an edit made while saving stays a change.
    commit: (next) => setStored(next ?? values),
  }
}

/** Asks the browser to confirm before the page is left while `when` is true. */
export function useLeaveWarning(when: boolean) {
  React.useEffect(() => {
    if (!when) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      // Older browsers need a value here; none of them show it.
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [when])
}

/* ------------------------------------------------------------- the mark */

export type UnsavedMarkProps = React.ComponentProps<"span"> & {
  show: boolean
  /** Read after the label by screen readers. */
  label?: string
}

/** A dot for a changed field. Put it inside the field's label so its words join the field's name. */
export function UnsavedMark({ show, label = "unsaved", className, ...props }: UnsavedMarkProps) {
  if (!show) return null
  return (
    <span data-slot="unsaved-mark" className={cn("inline-flex items-center", className)} {...props}>
      <span aria-hidden="true" className="ml-2 inline-block size-2 rounded-full bg-primary ring-1 ring-foreground" />
      <span className="sr-only">, {label}</span>
    </span>
  )
}

/* -------------------------------------------------------------- the bar */

export type UnsavedChangesBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** How many fields differ from what is stored. The bar shows while this is above 0. */
  count: number
  onSave: () => void | Promise<void>
  onDiscard: () => void
  /** "sticky" sits at the bottom of its scrolling parent; "fixed" at the bottom of the screen. */
  position?: "sticky" | "fixed"
  /** Warn before the page is closed while there are changes. */
  warnOnLeave?: boolean
  /** Save with Ctrl+S or Cmd+S while there are changes. */
  saveShortcut?: boolean
  /** The words for the count: (n) => "3 unsaved changes". */
  describe?: (count: number) => string
}

type Phase = "idle" | "saving" | "saved" | "failed"

export function UnsavedChangesBar({
  count,
  onSave,
  onDiscard,
  position = "sticky",
  warnOnLeave = false,
  saveShortcut = false,
  describe = (n) => `${n} unsaved ${n === 1 ? "change" : "changes"}`,
  className,
  ...props
}: UnsavedChangesBarProps) {
  const [phase, setPhase] = React.useState<Phase>("idle")
  const [status, setStatus] = React.useState("")
  const saveRef = React.useRef<() => void>(() => {})
  const timer = React.useRef<number | undefined>(undefined)

  useLeaveWarning(warnOnLeave && count > 0)
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  // A new edit after a save or a failure starts over.
  React.useEffect(() => {
    if (count > 0 && phase === "saved") setPhase("idle")
  }, [count, phase])

  async function save() {
    if (phase === "saving" || count === 0) return
    setPhase("saving")
    setStatus("Saving.")
    try {
      await onSave()
      setPhase("saved")
      setStatus("Changes saved.")
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setPhase((p) => (p === "saved" ? "idle" : p)), 2200)
    } catch {
      setPhase("failed")
      setStatus("Could not save your changes. Try again.")
    }
  }
  saveRef.current = save

  React.useEffect(() => {
    if (!saveShortcut) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        saveRef.current()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [saveShortcut])

  const open = count > 0 || phase === "saved"
  const saving = phase === "saving"

  return (
    <>
      <p role="status" className="sr-only">
        {status}
      </p>
      {open ? (
        <div
          data-slot="unsaved-changes-bar"
          data-phase={phase}
          role="region"
          aria-label="Unsaved changes"
          className={cn(
            "z-20 px-3 pb-3 sm:px-0 sm:pb-4",
            position === "fixed" ? "fixed inset-x-0 bottom-0 mx-auto max-w-2xl sm:px-4" : "sticky bottom-0",
            className
          )}
          {...props}
        >
          <div className="flex min-h-14 items-center gap-2 rounded-card bg-foreground py-2 pl-4 pr-2 text-background shadow-xl motion-safe:animate-pack-rise [animation-duration:220ms]">
            {phase === "saved" && count === 0 ? (
              <p className="mr-auto flex items-center gap-2.5 text-sm font-medium">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3.5 8.5l3 3 6-7" />
                </svg>
                Saved
              </p>
            ) : (
              <>
                <p className="mr-auto flex min-w-0 items-center gap-2.5 text-sm font-medium tabular-nums">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-primary" />
                  <span className="min-w-0">
                    {phase === "failed" ? (
                      <>
                        Not saved<span className="hidden sm:inline">. Check your connection and try again</span>
                      </>
                    ) : (
                      describe(count)
                    )}
                  </span>
                </p>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    onDiscard()
                    setPhase("idle")
                    setStatus("Changes discarded.")
                  }}
                  className="inline-flex h-10 shrink-0 items-center rounded-button px-3 text-sm font-medium text-background underline decoration-background/50 underline-offset-4 hover:decoration-background disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
                >
                  Discard
                </button>
                <button
                  type="button"
                  aria-busy={saving || undefined}
                  onClick={save}
                  className="relative inline-flex h-10 shrink-0 items-center justify-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
                >
                  <span className={cn(saving && "invisible")}>{phase === "failed" ? "Try again" : "Save"}</span>
                  {saving ? (
                    <span className="absolute inset-0 grid place-items-center">
                      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
                      </svg>
                      <span className="sr-only">Saving</span>
                    </span>
                  ) : null}
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
