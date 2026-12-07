"use client"

// designlang UI: textarea.
// Written for the library; no third-party code.
// A multi-line field that grows with its text from `rows` up to `maxRows`,
// then scrolls. It can carry a label, a hint, an error and a character count
// against a limit. The limit is soft: going over is allowed, shown in the
// count and marks the field invalid, so a pasted draft is never cut short.

import * as React from "react"

import { cn } from "@/lib/utils"

export type TextareaProps = Omit<React.ComponentProps<"textarea">, "rows"> & {
  label?: React.ReactNode
  /** Set after the label, e.g. "Optional". */
  note?: React.ReactNode
  /** Help shown under the field. */
  hint?: React.ReactNode
  /** When set, the field is marked invalid and this takes the hint's place. */
  error?: React.ReactNode
  /** Rows shown when empty. */
  rows?: number
  /** Rows it grows to before it scrolls. Set equal to `rows` to stop it growing. */
  maxRows?: number
  /** A soft character limit, shown as a count under the field. */
  limit?: number
  /** Classes for the wrapper around the label, field and messages. */
  wrapperClassName?: string
}

const useBrowserLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

export function Textarea({
  label,
  note,
  hint,
  error,
  rows = 3,
  maxRows = 8,
  limit,
  wrapperClassName,
  className,
  id: idProp,
  value: valueProp,
  defaultValue,
  onChange,
  ref: refProp,
  ...props
}: TextareaProps) {
  const base = React.useId()
  const id = idProp ?? `${base}-textarea`
  const hintId = `${base}-hint`
  const errorId = `${base}-error`
  const countId = `${base}-count`
  const ref = React.useRef<HTMLTextAreaElement | null>(null)
  // Keeps our own handle on the element and passes it on to the caller's ref.
  const setRef = React.useCallback(
    (el: HTMLTextAreaElement | null) => {
      ref.current = el
      if (typeof refProp === "function") refProp(el)
      else if (refProp) refProp.current = el
    },
    [refProp]
  )

  const [inner, setInner] = React.useState(String(defaultValue ?? ""))
  const text = valueProp !== undefined ? String(valueProp) : inner
  const length = Array.from(text).length
  const over = limit !== undefined && length > limit
  const left = limit !== undefined ? limit - length : 0
  const invalid = Boolean(error) || over || props["aria-invalid"] === true

  // Grow to fit, between `rows` and `maxRows` lines. The box is border-box,
  // so its height is the content's scroll height plus the two borders.
  const fit = React.useCallback(() => {
    const el = ref.current
    if (!el) return
    const cs = getComputedStyle(el)
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5
    const padding = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)
    const borders = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth)
    const least = line * rows + padding + borders
    const most = line * Math.max(maxRows, rows) + padding + borders
    el.style.height = "auto"
    const wanted = el.scrollHeight + borders
    el.style.height = `${Math.min(Math.max(wanted, least), most)}px`
    el.style.overflowY = wanted > most + 1 ? "auto" : "hidden"
  }, [rows, maxRows])

  useBrowserLayoutEffect(() => {
    fit()
  }, [fit, text])

  // Widths change line breaks, so fit again when the field is resized.
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === "undefined") return
    let width = el.offsetWidth
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width) return
      width = el.offsetWidth
      fit()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [fit])

  // Screen readers hear the count only near the limit, not on every key.
  const near = limit !== undefined && left <= Math.max(10, Math.round(limit * 0.1))
  const spoken =
    limit === undefined || !near
      ? ""
      : over
        ? `${-left} ${-left === 1 ? "character" : "characters"} over the limit`
        : `${left} ${left === 1 ? "character" : "characters"} left`

  const describedBy =
    [error ? errorId : null, hint ? hintId : null, limit !== undefined ? countId : null]
      .filter(Boolean)
      .join(" ") || undefined

  return (
    <div
      data-slot="textarea-field"
      data-invalid={invalid || undefined}
      className={cn("grid min-w-0 content-start gap-1.5", wrapperClassName)}
    >
      {label || note ? (
        <div className="flex items-baseline justify-between gap-3">
          {label ? (
            <label htmlFor={id} className="text-sm font-medium text-foreground">
              {label}
              {props.required ? (
                <span aria-hidden="true" className="ml-0.5">
                  *
                </span>
              ) : null}
            </label>
          ) : (
            <span />
          )}
          {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
        </div>
      ) : null}

      <textarea
        {...props}
        ref={setRef}
        data-slot="textarea"
        id={id}
        rows={rows}
        value={text}
        onChange={(event) => {
          setInner(event.target.value)
          onChange?.(event)
        }}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className={cn(
          "block w-full min-w-0 resize-none rounded-button border border-input bg-background px-3 py-2 text-base leading-relaxed text-foreground transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none placeholder:text-muted-foreground sm:text-sm",
          "hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-card disabled:opacity-60",
          "aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground",
          className
        )}
      />

      {error || hint || limit !== undefined ? (
        <div className="flex items-start justify-between gap-4">
          <div className="grid min-w-0 gap-1">
            {error ? (
              <p
                id={errorId}
                data-slot="textarea-error"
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
              <p id={hintId} data-slot="textarea-hint" className="text-sm text-muted-foreground">
                {hint}
              </p>
            ) : null}
          </div>
          {limit !== undefined ? (
            <p
              id={countId}
              data-slot="textarea-count"
              data-over={over || undefined}
              className={cn(
                "ml-auto shrink-0 text-sm text-muted-foreground tabular-nums",
                near && "text-foreground",
                over && "font-semibold"
              )}
            >
              {over ? (
                <>
                  {(-left).toLocaleString("en")} over
                  <span className="sr-only"> the limit of {limit.toLocaleString("en")} characters</span>
                </>
              ) : (
                <>
                  <span className="sr-only">Characters used: </span>
                  {length.toLocaleString("en")}
                  <span aria-hidden="true">/</span>
                  <span className="sr-only"> of </span>
                  {limit.toLocaleString("en")}
                </>
              )}
            </p>
          ) : null}
        </div>
      ) : null}

      <span role="status" className="sr-only">
        {spoken}
      </span>
    </div>
  )
}
