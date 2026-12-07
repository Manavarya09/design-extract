"use client"

// designlang UI: command palette.
// Built on Radix Dialog (MIT); styling and composition written for the library.
// The search box and list are hand-written: a filterable, grouped listbox
// with shortcut hints, an empty state and a footer of key hints. It opens
// with Cmd+K or Ctrl+K. `CommandPalettePanel` is the same thing without the
// dialog, for use inline or as a still picture.

import * as React from "react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

export type CommandPaletteItem = {
  id: string
  label: string
  /** A quieter line after the label: where it goes, or a detail of the record. */
  hint?: string
  /** A 16px drawing, or any small node such as initials in a circle. */
  icon?: React.ReactNode
  /** Keys shown at the right, one entry per key. A hint only: bind them yourself. */
  shortcut?: string[]
  /** Extra words the search should match. */
  keywords?: string[]
  onSelect?: () => void
}

export type CommandPaletteGroup = {
  heading: string
  items: CommandPaletteItem[]
}

export type CommandPalettePanelProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  groups: CommandPaletteGroup[]
  placeholder?: string
  /** What a screen reader calls the search box. */
  label?: string
  defaultQuery?: string
  /** Called after an item's own onSelect. */
  onSelect?: (item: CommandPaletteItem) => void
  /** Text for when nothing matches; gets the query. */
  empty?: (query: string) => React.ReactNode
  autoFocus?: boolean
  /** Extra classes for the scrolling list, to change its height. */
  listClassName?: string
}

const matches = (item: CommandPaletteItem, words: string[]) => {
  const hay = [item.label, item.hint ?? "", ...(item.keywords ?? [])].join(" ").toLowerCase()
  return words.every((word) => hay.includes(word))
}

function Key({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-input px-1 font-sans text-[0.6875rem] font-medium text-muted-foreground",
        className
      )}
    >
      {children}
    </kbd>
  )
}

/**
 * The palette without its dialog. Follows the WAI-ARIA Authoring Practices
 * combobox pattern with a listbox popup that is always shown: focus stays in
 * the input, aria-activedescendant names the active option, Up and Down (and
 * Home and End) move it, Enter runs it, Escape clears the search.
 */
export function CommandPalettePanel({
  groups,
  placeholder = "Search or run a command",
  label = "Search commands and records",
  defaultQuery = "",
  onSelect,
  empty,
  autoFocus = false,
  listClassName,
  className,
  ...props
}: CommandPalettePanelProps) {
  const base = React.useId()
  const [query, setQuery] = React.useState(defaultQuery)
  const [active, setActive] = React.useState(0)
  const listRef = React.useRef<HTMLDivElement>(null)

  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = groups
    .map((group) => ({ ...group, items: group.items.filter((item) => matches(item, words)) }))
    .filter((group) => group.items.length > 0)
  const flat = shown.flatMap((group) => group.items)
  const current = Math.min(active, Math.max(flat.length - 1, 0))
  const optionId = (item: CommandPaletteItem) => `${base}-option-${item.id}`

  const move = (to: number) => {
    if (!flat.length) return
    const next = (to + flat.length) % flat.length
    setActive(next)
    // Keep the active option in view, without scrolling the page around it.
    const list = listRef.current
    const option = list?.querySelector<HTMLElement>(`[data-index="${next}"]`)
    if (list && option) {
      const top = option.offsetTop - list.offsetTop
      if (top < list.scrollTop + 32) list.scrollTop = Math.max(top - 32, 0)
      else if (top + option.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = top + option.offsetHeight - list.clientHeight + 6
    }
  }
  const run = (item: CommandPaletteItem | undefined) => {
    if (!item) return
    item.onSelect?.()
    onSelect?.(item)
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      move(current + 1)
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      move(current - 1)
    } else if (event.key === "Home" && flat.length) {
      event.preventDefault()
      move(0)
    } else if (event.key === "End" && flat.length) {
      event.preventDefault()
      move(flat.length - 1)
    } else if (event.key === "Enter") {
      event.preventDefault()
      run(flat[current])
    } else if (event.key === "Escape" && query) {
      // First Escape clears the search; the next one reaches the dialog.
      event.preventDefault()
      setQuery("")
      setActive(0)
    }
  }

  let index = -1
  return (
    <div
      data-slot="command-palette-panel"
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-card border border-border bg-popover text-popover-foreground shadow-xl",
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-3 border-b border-input px-4">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5L14 14" />
        </svg>
        <input
          data-slot="command-palette-input"
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-controls={`${base}-list`}
          aria-autocomplete="list"
          aria-activedescendant={flat[current] ? optionId(flat[current]) : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            if (listRef.current) listRef.current.scrollTop = 0
          }}
          onKeyDown={onKeyDown}
          className="h-13 min-w-0 flex-1 border-0 border-input bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-[0.9375rem]"
        />
        <Key className="hidden sm:inline-grid">Esc</Key>
      </div>

      <div
        ref={listRef}
        id={`${base}-list`}
        role="listbox"
        aria-label="Results"
        data-slot="command-palette-list"
        className={cn("max-h-[min(24rem,60dvh)] overflow-y-auto overscroll-contain p-1.5", listClassName)}
      >
        {shown.map((group, groupIndex) => (
          <div key={group.heading} role="group" aria-labelledby={`${base}-group-${groupIndex}`}>
            <div
              id={`${base}-group-${groupIndex}`}
              className="px-2.5 pb-1 pt-2.5 text-xs font-medium text-muted-foreground"
            >
              {group.heading}
            </div>
            {group.items.map((item) => {
              index += 1
              const at = index
              const on = at === current
              return (
                <div
                  key={item.id}
                  id={optionId(item)}
                  role="option"
                  aria-selected={on}
                  data-index={at}
                  data-active={on ? "" : undefined}
                  data-slot="command-palette-option"
                  onPointerMove={() => {
                    if (!on) setActive(at)
                  }}
                  // Keep focus in the search box when an option is pressed.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => run(item)}
                  className="group/option flex min-h-10 cursor-default select-none items-center gap-3 rounded-button px-2.5 py-2 text-sm data-[active]:bg-foreground data-[active]:text-background [&_svg]:size-4 [&_svg]:shrink-0"
                >
                  {item.icon ? (
                    <span className="grid size-5 shrink-0 place-items-center">{item.icon}</span>
                  ) : null}
                  <span className="max-w-[75%] shrink-0 truncate font-medium">{item.label}</span>
                  {item.hint ? (
                    <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-muted-foreground group-data-[active]/option:text-background">
                      {item.hint}
                    </span>
                  ) : (
                    <span className="flex-1" />
                  )}
                  {item.shortcut ? (
                    <span className="flex shrink-0 gap-1">
                      {item.shortcut.map((key) => (
                        <Key
                          key={key}
                          className="group-data-[active]/option:border-background/40 group-data-[active]/option:text-background"
                        >
                          {key}
                        </Key>
                      ))}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </div>
        ))}
        {flat.length === 0 ? (
          <div data-slot="command-palette-empty" className="grid justify-items-center gap-1 px-6 py-10 text-center text-sm">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="mb-2 size-7 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="M15.5 15.5L20 20M8.5 10.5h4" />
            </svg>
            {empty ? (
              empty(query)
            ) : (
              <>
                <p className="font-medium">Nothing matches “{query}”</p>
                <p className="text-muted-foreground">Check the spelling, or try fewer letters.</p>
              </>
            )}
          </div>
        ) : null}
      </div>

      <div
        data-slot="command-palette-footer"
        className="flex items-center gap-x-4 gap-y-1 border-t border-border bg-background px-4 py-2.5 text-xs text-muted-foreground"
      >
        <span className="flex items-center gap-1.5">
          <Key>
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9.5v-7M3 5.5l3-3 3 3" />
            </svg>
          </Key>
          <Key>
            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2.5v7M3 6.5l3 3 3-3" />
            </svg>
          </Key>
          Move
        </span>
        <span className="flex items-center gap-1.5">
          <Key>Enter</Key>
          Open
        </span>
        <span role="status" className="ml-auto tabular-nums">
          {flat.length === 1 ? "1 result" : `${flat.length} results`}
        </span>
      </div>
    </div>
  )
}

export type CommandPaletteProps = Omit<CommandPalettePanelProps, "autoFocus"> & {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** The dialog's name for screen readers. */
  title?: string
  /** Open and close with Cmd+K on a Mac and Ctrl+K elsewhere. On by default. */
  hotkey?: boolean
  /** A button that opens the palette, if you want one. */
  trigger?: React.ReactNode
}

/** The palette in a dialog. Choosing an item closes it. */
export function CommandPalette({
  open: controlled,
  defaultOpen = false,
  onOpenChange,
  title = "Command palette",
  hotkey = true,
  trigger,
  onSelect,
  className,
  ...panel
}: CommandPaletteProps) {
  const [inner, setInner] = React.useState(defaultOpen)
  const open = controlled ?? inner
  const openRef = React.useRef(open)
  openRef.current = open
  const changeRef = React.useRef(onOpenChange)
  changeRef.current = onOpenChange
  const setOpen = React.useCallback((next: boolean) => {
    setInner(next)
    changeRef.current?.(next)
  }, [])

  React.useEffect(() => {
    if (!hotkey) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.altKey) {
        event.preventDefault()
        setOpen(!openRef.current)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [hotkey, setOpen])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          data-slot="command-palette-overlay"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
        />
        <DialogPrimitive.Content
          data-slot="command-palette"
          aria-describedby={undefined}
          // Radix hears Escape first. With text in the search box, leave the
          // dialog open so the panel can clear the search instead.
          onEscapeKeyDown={(event) => {
            const target = event.target
            if (target instanceof HTMLInputElement && target.value) event.preventDefault()
          }}
          className="fixed inset-x-4 top-[12dvh] z-50 mx-auto max-w-xl outline-none data-[state=open]:motion-safe:animate-pack-rise [animation-duration:200ms]"
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <CommandPalettePanel
            autoFocus
            className={className}
            onSelect={(item) => {
              onSelect?.(item)
              setOpen(false)
            }}
            {...panel}
          />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
