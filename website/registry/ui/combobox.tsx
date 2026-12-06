"use client"

// designlang UI: combobox.
// Written for the library; no third-party code.
// A text input that filters a list of options as you type. It follows the
// WAI-ARIA Authoring Practices "combobox with listbox popup" pattern (list
// autocomplete, manual selection): focus stays in the input and the active
// option is pointed to with aria-activedescendant. The list is also exported
// as plain markup (ComboboxList, ComboboxOption) so it can be drawn open.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ComboboxItem = {
  value: string
  label: string
  /** A second, quieter line under the label. */
  description?: string
  /** Shown before the label: initials, an icon, a flag. */
  leading?: React.ReactNode
  /** Extra words that should match but are not shown. */
  keywords?: string
  disabled?: boolean
}

/* The list as plain markup ------------------------------------------------ */

const panelClass =
  "overflow-hidden rounded-card border border-border bg-popover text-popover-foreground shadow-xl"

export type ComboboxListProps = React.ComponentProps<"div"> & {
  /** What to show when there are no options. */
  empty?: React.ReactNode
}

export function ComboboxList({
  empty,
  className,
  children,
  ...props
}: ComboboxListProps) {
  const hasOptions = React.Children.count(children) > 0
  return (
    <div data-slot="combobox-panel" className={cn(panelClass, className)}>
      <div
        role="listbox"
        data-slot="combobox-list"
        className="max-h-72 overflow-y-auto overscroll-contain p-1 empty:p-0"
        {...props}
      >
        {children}
      </div>
      {!hasOptions && empty ? (
        <div
          data-slot="combobox-empty"
          className="px-3.5 py-4 text-sm text-muted-foreground"
        >
          {empty}
        </div>
      ) : null}
    </div>
  )
}

export type ComboboxOptionProps = Omit<React.ComponentProps<"div">, "children"> & {
  item: ComboboxItem
  /** The row the arrow keys are on. */
  active?: boolean
  selected?: boolean
  /** Typed text; the part of the label that matches is emphasised. */
  query?: string
}

function Emphasis({ text, query }: { text: string; query?: string }) {
  const q = query?.trim().toLowerCase()
  const at = q ? text.toLowerCase().indexOf(q) : -1
  if (!q || at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <span className="font-semibold underline decoration-1 underline-offset-[3px]">
        {text.slice(at, at + q.length)}
      </span>
      {text.slice(at + q.length)}
    </>
  )
}

export function ComboboxOption({
  item,
  active = false,
  selected = false,
  query,
  className,
  ...props
}: ComboboxOptionProps) {
  return (
    <div
      role="option"
      data-slot="combobox-option"
      aria-selected={selected}
      aria-disabled={item.disabled || undefined}
      data-active={active ? "" : undefined}
      className={cn(
        // The active row is inverted, so it reads on any brand's panel colour.
        "group flex cursor-default items-center gap-3 rounded-[min(var(--radius-button),0.5rem)] px-2.5 py-2 text-sm text-popover-foreground select-none aria-disabled:opacity-50 data-[active]:bg-foreground data-[active]:text-background",
        className
      )}
      {...props}
    >
      {item.leading ? (
        <span data-slot="combobox-leading" className="flex shrink-0 items-center">
          {item.leading}
        </span>
      ) : null}
      <span className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)]">
        <span className="truncate font-medium">
          <Emphasis text={item.label} query={query} />
        </span>
        {item.description ? (
          <span className="truncate text-[0.8125rem] text-muted-foreground group-data-[active]:text-background">
            {item.description}
          </span>
        ) : null}
      </span>
      {selected ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      ) : null}
    </div>
  )
}

/* Combobox ---------------------------------------------------------------- */

export type ComboboxProps = {
  items: ComboboxItem[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  placeholder?: string
  /** Shown when nothing matches; a function gets the typed text. */
  empty?: React.ReactNode | ((query: string) => React.ReactNode)
  /** Replaces the built-in match on label, description and keywords. */
  filter?: (item: ComboboxItem, query: string) => boolean
  /** Before the input, e.g. a search icon. */
  leading?: React.ReactNode
  id?: string
  name?: string
  disabled?: boolean
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  className?: string
  listClassName?: string
}

const defaultFilter = (item: ComboboxItem, query: string) =>
  `${item.label} ${item.description ?? ""} ${item.keywords ?? ""}`
    .toLowerCase()
    .includes(query.toLowerCase())

export function Combobox({
  items,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  placeholder = "Search",
  empty = "No matches.",
  filter = defaultFilter,
  leading,
  id,
  name,
  disabled,
  className,
  listClassName,
  ...aria
}: ComboboxProps) {
  const auto = React.useId()
  const listId = `${auto}-list`
  const optionId = (index: number) => `${auto}-option-${index}`

  const [inner, setInner] = React.useState<string | null>(defaultValue)
  const value = valueProp !== undefined ? valueProp : inner
  const chosen = items.find((item) => item.value === value) ?? null

  const [open, setOpen] = React.useState(false)
  // null: the input shows the chosen label. A string: what is being typed.
  const [query, setQuery] = React.useState<string | null>(null)
  const [active, setActive] = React.useState(-1)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)

  const typed = query?.trim() ?? ""
  const shown = typed ? items.filter((item) => filter(item, typed)) : items
  const text = query ?? chosen?.label ?? ""

  const step = (from: number, by: 1 | -1) => {
    if (!shown.some((item) => !item.disabled)) return -1
    let next = from
    for (let i = 0; i < shown.length; i += 1) {
      next = (next + by + shown.length) % shown.length
      if (!shown[next].disabled) return next
    }
    return from
  }

  const close = () => {
    setOpen(false)
    setQuery(null)
    setActive(-1)
  }

  const choose = (item: ComboboxItem | null) => {
    const next = item?.value ?? null
    setInner(next)
    onValueChange?.(next)
    close()
  }

  // Keep the active row in view while the arrow keys move it.
  React.useEffect(() => {
    if (!open || active < 0) return
    const row = listRef.current?.querySelector<HTMLElement>("[data-active]")
    row?.scrollIntoView({ block: "nearest" })
  }, [open, active])

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault()
        const by = event.key === "ArrowDown" ? 1 : -1
        if (!open) {
          setOpen(true)
          const at = shown.findIndex((item) => item.value === value)
          setActive(at >= 0 ? at : step(by === 1 ? -1 : 0, by))
        } else {
          setActive(step(active < 0 && by === -1 ? 0 : active, by))
        }
        break
      }
      case "Home":
      case "End":
        if (open && shown.length) {
          event.preventDefault()
          setActive(event.key === "Home" ? step(-1, 1) : step(0, -1))
        }
        break
      case "Enter":
        if (open && active >= 0 && shown[active]) {
          event.preventDefault()
          choose(shown[active])
        }
        break
      case "Escape":
        if (open) {
          event.preventDefault()
          close()
        } else if (text) {
          event.preventDefault()
          choose(null)
        }
        break
      case "Tab":
        if (open) close()
        break
    }
  }

  const emptyNode = typeof empty === "function" ? empty(typed) : empty

  return (
    <div
      data-slot="combobox"
      className={cn("relative w-full min-w-0", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
    >
      <div
        data-slot="combobox-box"
        className="flex h-10 w-full min-w-0 items-center gap-2 rounded-button border border-input bg-background px-3 text-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-card has-[:disabled]:opacity-60 has-[[aria-invalid=true]]:border-foreground has-[[aria-invalid=true]]:ring-1 has-[[aria-invalid=true]]:ring-foreground"
      >
        {leading ? (
          <span className="flex shrink-0 items-center text-muted-foreground [&_svg]:size-4">
            {leading}
          </span>
        ) : null}
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          data-slot="combobox-input"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          aria-label={aria["aria-label"]}
          aria-labelledby={aria["aria-labelledby"]}
          aria-describedby={aria["aria-describedby"]}
          aria-invalid={aria["aria-invalid"] || undefined}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          value={text}
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            setOpen(true)
            const matches = next.trim() ? items.filter((item) => filter(item, next.trim())) : items
            setActive(next.trim() ? matches.findIndex((item) => !item.disabled) : -1)
          }}
          onMouseDown={() => {
            if (!disabled) setOpen(true)
          }}
          onKeyDown={onKeyDown}
          className="h-full w-full min-w-0 flex-1 border-0 border-input bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed sm:text-sm"
        />
        {text && !disabled ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear"
            data-slot="combobox-clear"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              choose(null)
              inputRef.current?.focus()
            }}
            className="-mr-1 grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        ) : null}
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
      </div>
      {name ? <input type="hidden" name={name} value={value ?? ""} /> : null}

      <ComboboxList
        id={listId}
        ref={listRef}
        hidden={!open}
        aria-label={aria["aria-label"] ?? "Suggestions"}
        empty={emptyNode}
        // Keep focus in the input when the list is pressed.
        onMouseDown={(event) => event.preventDefault()}
        className={cn(
          "absolute top-full right-0 left-0 z-50 mt-1.5 motion-safe:animate-pack-rise motion-safe:[animation-duration:160ms]",
          !open && "hidden",
          listClassName
        )}
      >
        {open
          ? shown.map((item, index) => (
              <ComboboxOption
                key={item.value}
                id={optionId(index)}
                item={item}
                query={typed}
                active={index === active}
                selected={item.value === value}
                onMouseMove={() => {
                  if (!item.disabled && index !== active) setActive(index)
                }}
                onClick={() => {
                  if (!item.disabled) choose(item)
                }}
              />
            ))
          : null}
      </ComboboxList>

      <span role="status" className="sr-only">
        {open
          ? shown.length
            ? `${shown.length} ${shown.length === 1 ? "match" : "matches"}`
            : "No matches"
          : ""}
      </span>
    </div>
  )
}
