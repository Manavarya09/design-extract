"use client"

// designlang UI: date picker.
// Built on Radix Popover (MIT); styling and composition written for the library.
// A month calendar, written for the library to the WAI-ARIA Authoring
// Practices date grid pattern, and a button that opens it in a popover.
// Dates are ISO strings ("2026-05-14") and "today" is a prop, so the same
// markup renders on the server and in the browser. No date library.

import * as React from "react"
import { Popover } from "radix-ui"

import { cn } from "@/lib/utils"

/* Date arithmetic on ISO strings ------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, "0")
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`
const parts = (iso: string) => iso.split("-").map(Number) as [number, number, number]
const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
const daysIn = (y: number, m: number) =>
  m === 2 ? (isLeap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31

// Days since 1970-01-01 in the Gregorian calendar, and back.
function toDays(iso: string) {
  const [year, m, d] = parts(iso)
  const y = m <= 2 ? year - 1 : year
  const era = Math.floor(y / 400)
  const yoe = y - era * 400
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy
  return era * 146097 + doe - 719468
}
function fromDays(days: number) {
  const z = days + 719468
  const era = Math.floor(z / 146097)
  const doe = z - era * 146097
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365)
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100))
  const mp = Math.floor((5 * doy + 2) / 153)
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1
  const m = mp < 10 ? mp + 3 : mp - 9
  return toIso(yoe + era * 400 + (m <= 2 ? 1 : 0), m, d)
}

/** 0 is Sunday. */
export const weekdayOf = (iso: string) => (((toDays(iso) + 4) % 7) + 7) % 7
export const addDays = (iso: string, by: number) => fromDays(toDays(iso) + by)
export function addMonths(iso: string, by: number) {
  const [y, m, d] = parts(iso)
  const index = y * 12 + (m - 1) + by
  const year = Math.floor(index / 12)
  const month = (index % 12) + 1
  return toIso(year, month, Math.min(d, daysIn(year, month)))
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

/** "Thu 14 May 2026", or with `long` "Thursday 14 May 2026". */
export function formatDate(
  iso: string,
  { long = false, monthNames = MONTHS, weekdayNames = WEEKDAYS } = {}
) {
  const [y, m, d] = parts(iso)
  const weekday = weekdayNames[weekdayOf(iso)]
  return long
    ? `${weekday} ${d} ${monthNames[m - 1]} ${y}`
    : `${weekday.slice(0, 3)} ${d} ${monthNames[m - 1].slice(0, 3)} ${y}`
}

/* Calendar ----------------------------------------------------------------- */

export type CalendarProps = Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> & {
  /** Today's date, "YYYY-MM-DD". Passed in so server and browser agree. */
  today: string
  /** The chosen day, "YYYY-MM-DD". */
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string) => void
  /** The month on show, "YYYY-MM". */
  month?: string
  defaultMonth?: string
  onMonthChange?: (month: string) => void
  /** Days that cannot be chosen: a list, or a test run on each day. */
  unavailable?: string[] | ((iso: string) => boolean)
  /** First and last day that can be chosen. */
  min?: string
  max?: string
  /** 0 starts the week on Sunday, 1 on Monday. */
  weekStartsOn?: 0 | 1
  monthNames?: string[]
  /** Full weekday names, Sunday first. */
  weekdayNames?: string[]
  /** Move focus to the calendar's day when it appears (for popovers). */
  autoFocus?: boolean
}

const navButton =
  "grid size-8 place-items-center rounded-button border border-input bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40"

export function Calendar({
  today,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  unavailable,
  min,
  max,
  weekStartsOn = 1,
  monthNames = MONTHS,
  weekdayNames = WEEKDAYS,
  autoFocus = false,
  className,
  ...props
}: CalendarProps) {
  const captionId = React.useId()
  const [innerValue, setInnerValue] = React.useState(defaultValue)
  const value = valueProp !== undefined ? valueProp : innerValue
  const [innerMonth, setInnerMonth] = React.useState(
    defaultMonth ?? (value ?? today).slice(0, 7)
  )
  const month = monthProp ?? innerMonth
  const [year, monthNumber] = month.split("-").map(Number)
  const first = toIso(year, monthNumber, 1)
  const last = toIso(year, monthNumber, daysIn(year, monthNumber))

  // The day the arrow keys are on. Only one day is in the tab order.
  const [focused, setFocused] = React.useState<string | null>(null)
  const inMonth = (iso: string | null | undefined) => Boolean(iso && iso.slice(0, 7) === month)
  const tabStop = inMonth(focused) ? focused : inMonth(value) ? value : inMonth(today) ? today : first

  const gridRef = React.useRef<HTMLTableSectionElement>(null)
  const moveFocus = React.useRef(autoFocus)
  React.useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()
  })

  const isUnavailable = (iso: string) =>
    Boolean(
      (min && iso < min) ||
        (max && iso > max) ||
        (typeof unavailable === "function" ? unavailable(iso) : unavailable?.includes(iso))
    )

  const showMonth = (next: string) => {
    setInnerMonth(next)
    onMonthChange?.(next)
  }
  const goTo = (iso: string) => {
    const target = min && iso < min ? min : max && iso > max ? max : iso
    setFocused(target)
    moveFocus.current = true
    if (target.slice(0, 7) !== month) showMonth(target.slice(0, 7))
  }
  const choose = (iso: string) => {
    if (isUnavailable(iso)) return
    setFocused(iso)
    setInnerValue(iso)
    onValueChange?.(iso)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const from = (event.target as HTMLElement).dataset.date
    if (!from) return
    const column = (weekdayOf(from) - weekStartsOn + 7) % 7
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(from, -1),
      ArrowRight: () => addDays(from, 1),
      ArrowUp: () => addDays(from, -7),
      ArrowDown: () => addDays(from, 7),
      Home: () => addDays(from, -column),
      End: () => addDays(from, 6 - column),
      PageUp: () => addMonths(from, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(from, event.shiftKey ? 12 : 1),
    }
    const move = moves[event.key]
    if (!move) return
    event.preventDefault()
    goTo(move())
  }

  // The month as rows of seven; null where the week belongs to another month.
  const lead = (weekdayOf(first) - weekStartsOn + 7) % 7
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysIn(year, monthNumber) }, (_, i) => toIso(year, monthNumber, i + 1)),
  ]
  while (cells.length % 7) cells.push(null)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  const columns = Array.from({ length: 7 }, (_, i) => weekdayNames[(i + weekStartsOn) % 7])

  const previous = addMonths(first, -1).slice(0, 7)
  const next = addMonths(first, 1).slice(0, 7)

  return (
    <div data-slot="calendar" className={cn("w-full min-w-[15.75rem]", className)} {...props}>
      <div className="flex items-center justify-between gap-2 pb-3">
        <p id={captionId} aria-live="polite" className="pl-1 text-sm font-pack-heading">
          {monthNames[monthNumber - 1]} {year}
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            aria-label="Previous month"
            disabled={Boolean(min && first <= min)}
            onClick={() => showMonth(previous)}
            className={navButton}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9.5 3.5 5 8l4.5 4.5" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next month"
            disabled={Boolean(max && last >= max)}
            onClick={() => showMonth(next)}
            className={navButton}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6.5 3.5 11 8l-4.5 4.5" />
            </svg>
          </button>
        </div>
      </div>

      <table role="grid" aria-labelledby={captionId} className="w-full table-fixed border-collapse">
        <thead>
          <tr>
            {columns.map((name) => (
              <th key={name} scope="col" abbr={name} className="h-8 text-center text-xs font-medium text-muted-foreground">
                {name.slice(0, 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody ref={gridRef} onKeyDown={onKeyDown}>
          {weeks.map((week, row) => (
            <tr key={row}>
              {week.map((iso, column) => {
                if (!iso) return <td key={column} className="p-0" />
                const off = isUnavailable(iso)
                const selected = iso === value
                const isToday = iso === today
                return (
                  <td key={column} role="gridcell" aria-selected={selected} className="p-0 py-0.5 text-center">
                    <button
                      type="button"
                      data-slot="calendar-day"
                      data-date={iso}
                      tabIndex={iso === tabStop ? 0 : -1}
                      aria-label={`${formatDate(iso, { long: true, monthNames, weekdayNames })}${isToday ? ", today" : ""}${off ? ", unavailable" : ""}`}
                      aria-current={isToday ? "date" : undefined}
                      aria-disabled={off || undefined}
                      onClick={() => choose(iso)}
                      onFocus={() => setFocused(iso)}
                      className={cn(
                        "relative mx-auto grid size-9 place-items-center rounded-button border border-transparent text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        isToday && "font-semibold after:absolute after:bottom-1 after:size-1 after:rounded-full after:bg-current",
                        selected
                          ? "bg-primary font-semibold text-primary-foreground"
                          : off
                            ? "cursor-not-allowed text-muted-foreground line-through"
                            : "text-foreground hover:border-input"
                      )}
                    >
                      {Number(iso.slice(8))}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* Date picker -------------------------------------------------------------- */

export type DatePickerProps = Pick<
  CalendarProps,
  "today" | "value" | "defaultValue" | "onValueChange" | "unavailable" | "min" | "max" | "weekStartsOn" | "monthNames" | "weekdayNames"
> & {
  placeholder?: string
  /** How the chosen day reads on the button. */
  format?: (iso: string) => string
  id?: string
  disabled?: boolean
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  /** Classes for the button. */
  className?: string
  /** Classes for the popover panel. */
  contentClassName?: string
}

export function DatePicker({
  today,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  placeholder = "Pick a date",
  format,
  id,
  disabled,
  className,
  contentClassName,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
  ...calendar
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [inner, setInner] = React.useState(defaultValue)
  const value = valueProp !== undefined ? valueProp : inner
  const text = value
    ? (format ?? ((iso: string) => formatDate(iso, calendar)))(value)
    : placeholder

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          data-slot="date-picker-trigger"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledby}
          aria-describedby={ariaDescribedby}
          aria-invalid={ariaInvalid || undefined}
          data-empty={value ? undefined : ""}
          className={cn(
            "flex h-10 w-full min-w-0 items-center gap-2.5 rounded-button border border-input bg-background px-3 text-left text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-card disabled:opacity-60 aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground data-[empty]:text-muted-foreground data-[state=open]:border-foreground",
            className
          )}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="1.5" />
            <path d="M2.5 6.75h11M5.5 1.75v3M10.5 1.75v3" />
          </svg>
          <span className="min-w-0 flex-1 truncate tabular-nums">{text}</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-slot="date-picker-content"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          // The calendar puts focus on its day instead of the first button.
          onOpenAutoFocus={(event) => event.preventDefault()}
          className={cn(
            "z-50 w-[18.5rem] max-w-[calc(100vw-1.5rem)] rounded-card border border-border bg-popover p-3 text-popover-foreground shadow-xl outline-none data-[state=open]:motion-safe:animate-pack-rise data-[state=open]:motion-safe:[animation-duration:160ms]",
            contentClassName
          )}
        >
          <Calendar
            {...calendar}
            today={today}
            value={value}
            autoFocus
            onValueChange={(next) => {
              setInner(next)
              onValueChange?.(next)
              setOpen(false)
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
