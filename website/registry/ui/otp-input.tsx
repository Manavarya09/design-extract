"use client"

// designlang UI: one-time code input.
// Written for the library; no third-party code.
// A row of boxes for a verification code. Underneath is one real input, so
// there is one label, one value, autofill from a text message
// (autocomplete="one-time-code") and the number keypad on phones; the boxes
// are only drawn. Typing fills the next box, pasting fills them all, Backspace
// steps back, the arrow keys and Home and End move between boxes.

import * as React from "react"

import { cn } from "@/lib/utils"

export type OtpInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "size" | "maxLength"
> & {
  /** How many boxes. */
  length?: number
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Called once every box is filled. */
  onComplete?: (value: string) => void
  /** Digits only (the default), or letters and digits. */
  mode?: "numeric" | "alphanumeric"
  /** Draw a gap with a dash after every this many boxes, e.g. 3 for 123-456. */
  groupSize?: number
  label?: React.ReactNode
  hint?: React.ReactNode
  /** When set, the code is marked invalid and this is shown under it. */
  error?: React.ReactNode
  /** Classes for the wrapper around the label, boxes and messages. */
  wrapperClassName?: string
}

const useBrowserLayoutEffect =
  typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

export function OtpInput({
  length = 6,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onComplete,
  mode = "numeric",
  groupSize,
  label,
  hint,
  error,
  disabled,
  wrapperClassName,
  className,
  id: idProp,
  onFocus,
  onBlur,
  onKeyDown,
  onPaste,
  ...props
}: OtpInputProps) {
  const base = React.useId()
  const id = idProp ?? `${base}-otp`
  const hintId = `${base}-hint`
  const errorId = `${base}-error`
  const inputRef = React.useRef<HTMLInputElement>(null)
  const boxRefs = React.useRef<(HTMLDivElement | null)[]>([])

  const clean = React.useCallback(
    (raw: string) =>
      (mode === "numeric" ? raw.replace(/\D/g, "") : raw.replace(/[^0-9a-z]/gi, "").toUpperCase()).slice(0, length),
    [mode, length]
  )

  const [inner, setInner] = React.useState(() => clean(defaultValue))
  const value = valueProp !== undefined ? clean(valueProp) : inner
  const [focused, setFocused] = React.useState(false)
  const [active, setActive] = React.useState(0)

  // The box a caret position points at, and the selection that shows it: the
  // character in a filled box is selected, so typing replaces it.
  const place = React.useCallback(
    (index: number, current: string) => {
      const el = inputRef.current
      const at = Math.max(0, Math.min(index, current.length, length - 1))
      setActive(at)
      if (!el) return
      if (at < current.length) el.setSelectionRange(at, at + 1)
      else el.setSelectionRange(at, at)
    },
    [length]
  )

  // Where the caret goes once React has written a new value into the input.
  const pending = React.useRef<number | null>(null)
  useBrowserLayoutEffect(() => {
    if (pending.current === null) return
    place(pending.current, value)
    pending.current = null
  })

  const commit = (next: string, caret: number) => {
    if (next === value) {
      // Nothing changes (a letter in a digits-only code): put the caret back.
      place(caret, next)
      return
    }
    pending.current = caret
    if (valueProp === undefined) setInner(next)
    onValueChange?.(next)
    if (next.length === length) onComplete?.(next)
  }

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value
    const rawCaret = event.target.selectionStart ?? raw.length
    // A whole code arriving at once (autofill, or a keyboard's suggestion) replaces everything.
    const whole = clean(raw)
    if (raw.length - value.length > 1 && whole.length === length) {
      commit(whole, length)
      return
    }
    // Something was typed but none of it is allowed (a letter over a digit):
    // keep the code as it was instead of losing the character underneath.
    if (raw.length >= value.length && whole.length < value.length) {
      commit(value, active)
      return
    }
    commit(whole, clean(raw.slice(0, rawCaret)).length)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented) return
    const el = event.currentTarget
    const start = el.selectionStart ?? 0
    const end = el.selectionEnd ?? start
    const last = Math.min(value.length, length - 1)
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault()
        place(active - 1, value)
        return
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault()
        place(Math.min(active + 1, last), value)
        return
      case "Home":
        event.preventDefault()
        place(0, value)
        return
      case "End":
        event.preventDefault()
        place(last, value)
        return
      case "Backspace": {
        event.preventDefault()
        if (end - start > 1) {
          commit(value.slice(0, start) + value.slice(end), start)
        } else if (active < value.length) {
          // A filled box: clear it and stay, so the caret sits in the box just emptied.
          commit(value.slice(0, active) + value.slice(active + 1), active)
        } else if (active > 0) {
          // The empty box after the last character: clear the one before.
          commit(value.slice(0, active - 1), active - 1)
        }
        return
      }
      case "Delete": {
        event.preventDefault()
        if (end - start > 1) commit(value.slice(0, start) + value.slice(end), start)
        else if (active < value.length) commit(value.slice(0, active) + value.slice(active + 1), active)
        return
      }
    }
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    onPaste?.(event)
    if (event.defaultPrevented) return
    event.preventDefault()
    const text = clean(event.clipboardData.getData("text"))
    if (!text) return
    // A full code fills every box wherever the caret is; a part fills from the caret.
    if (text.length >= length) {
      commit(text.slice(0, length), length)
      return
    }
    const el = event.currentTarget
    const start = el.selectionStart ?? active
    const end = el.selectionEnd ?? start
    const next = clean(value.slice(0, start) + text + value.slice(end))
    commit(next, start + text.length)
  }

  // A click lands on the input over the boxes: pick the box under the pointer.
  const onPointerUp = (event: React.PointerEvent<HTMLInputElement>) => {
    if (disabled) return
    let index = length - 1
    for (let i = 0; i < length; i += 1) {
      const box = boxRefs.current[i]?.getBoundingClientRect()
      if (box && event.clientX < box.right + 4) {
        index = i
        break
      }
    }
    place(index, value)
  }

  const invalid = Boolean(error) || props["aria-invalid"] === true
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined
  const cells = Array.from({ length }, (_, i) => i)

  return (
    <div
      data-slot="otp-field"
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
      className={cn("grid min-w-0 content-start gap-2", wrapperClassName)}
    >
      {label ? (
        <label htmlFor={id} className="text-sm font-medium text-foreground">
          {label}
        </label>
      ) : null}

      <div data-slot="otp-boxes" className={cn("relative flex w-fit max-w-full min-w-0 items-center gap-1.5 sm:gap-2", className)}>
        {cells.map((i) => {
          const char = value[i]
          const isActive = focused && i === active
          return (
            <React.Fragment key={i}>
              {groupSize && i > 0 && i % groupSize === 0 ? (
                <span aria-hidden="true" className="h-px w-2.5 shrink-0 bg-input sm:w-3" />
              ) : null}
              <div
                ref={(el) => {
                  boxRefs.current[i] = el
                }}
                aria-hidden="true"
                data-slot="otp-box"
                data-active={isActive || undefined}
                data-filled={char ? "" : undefined}
                className={cn(
                  "relative grid aspect-[5/6] w-10 min-w-0 shrink place-items-center rounded-button border border-input bg-background text-xl font-medium text-foreground tabular-nums transition-[border-color,box-shadow,scale] duration-150 motion-reduce:transition-none sm:w-12",
                  char && !isActive && !invalid && "border-foreground/50",
                  invalid && "border-foreground ring-1 ring-foreground",
                  isActive && "border-foreground ring-2 ring-ring",
                  disabled && "bg-card opacity-60"
                )}
              >
                {char ? (
                  <span key={char} className="motion-safe:animate-pack-rise motion-safe:[animation-duration:220ms]">
                    {char}
                  </span>
                ) : isActive ? (
                  <span className="h-6 w-px bg-foreground motion-safe:animate-pulse" />
                ) : null}
              </div>
            </React.Fragment>
          )
        })}

        {/* The real field: on top of the boxes, its own text and caret invisible. */}
        <input
          {...props}
          ref={inputRef}
          id={id}
          type="text"
          inputMode={mode === "numeric" ? "numeric" : "text"}
          pattern={mode === "numeric" ? "[0-9]*" : "[0-9A-Za-z]*"}
          autoComplete="one-time-code"
          autoCapitalize={mode === "numeric" ? "off" : "characters"}
          autoCorrect="off"
          spellCheck={false}
          value={value}
          disabled={disabled}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          onChange={onChange}
          onBeforeInput={(event) => {
            const data = (event.nativeEvent as InputEvent).data
            if (data && !clean(data)) event.preventDefault()
          }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onPointerUp={onPointerUp}
          onFocus={(event) => {
            setFocused(true)
            place(value.length, value)
            onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          data-slot="otp-input"
          // 16px text, so phones do not zoom in when it is focused.
          className="absolute inset-0 h-full w-full cursor-text border-0 border-input bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
        />
      </div>

      {error ? (
        <p
          id={errorId}
          data-slot="otp-error"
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
        <p id={hintId} data-slot="otp-hint" className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
