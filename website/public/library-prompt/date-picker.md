Build a React UI component called `DatePicker`: "Date picker".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/date-picker.json
```

It writes `components/designlang/date-picker.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A month calendar in a popover that opens from a button showing the chosen date; the calendar is also exported for use inline. Takes the month, value and today as ISO strings, and supports unavailable days and a first and last day.

## How it works

A month calendar, written for the library to the WAI-ARIA Authoring Practices date grid pattern, and a button that opens it in a popover. Dates are ISO strings ("2026-05-14") and "today" is a prop, so the same markup renders on the server and in the browser. No date library.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `weekdayOf`, `addDays`, `addMonths`, `formatDate`, `Calendar`, `DatePicker`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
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
```

Defaults, when a prop is left out:

- `Calendar`: `defaultValue = null`, `weekStartsOn = 1`, `monthNames = MONTHS`, `weekdayNames = WEEKDAYS`, `autoFocus = false`
- `DatePicker`: `defaultValue = null`, `placeholder = "Pick a date"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Calendar today={TODAY} min={TODAY} max="2026-07-31" unavailable={unavailable} value={day} onValueChange={pick} month={month} onMonthChange={setMonth} />
<DatePicker id="demo-date" aria-labelledby="demo-date-label demo-date" today={TODAY} min={TODAY} max="2026-07-31" unavailable={unavailable} value={day} onValueChange={pick} />
```

## Keyboard and screen readers

The calendar is a grid: arrow keys move by day and week, Home and End go to the ends of the week, Page Up and Page Down change month (with Shift, year), and Enter or Space chooses. Each day is announced with its full date, and whether it is today, chosen or unavailable. The popover is Radix Popover, so Escape closes it and focus returns to the button.

## Done when

- The file exports `weekdayOf`, `addDays`, `addMonths`, `formatDate`, `Calendar`, `DatePicker` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
