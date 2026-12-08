Build a React Native mobile app screen called `CalendarDay`: "Calendar day".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-calendar-day.json
```

It writes `components/mobile/calendar-day.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A day in a calendar: the date set large beside the weekday and how much of the day is booked, a week strip with the open day as a tall dark pill and dots on busy days, and an hour timeline with events drawn to their length in three weights, the people going as overlapping initials, a labelled line for the time now, and a floating add button.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `CalendarDay`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CalendarDayItem = {
  id: string
  /** One or three letters, for the strip: "W". */
  weekday: string
  /** In full, for the heading: "Wednesday". */
  name: string
  /** The day of the month. */
  date: number
  /** In full, for screen readers: "Wednesday 9 December". */
  label: string
}

export type CalendarEvent = {
  id: string
  /** The day it falls on. */
  dayId: string
  title: string
  place?: string
  /** Hours on a 24 hour clock, with minutes as a fraction: 9.5 is 9:30. */
  start: number
  end: number
  /** primary: the accent. strong: inverted. soft: a card with an accent edge. */
  tone?: "primary" | "strong" | "soft"
  /** Initials of the people going. Up to three are shown. */
  people?: string[]
}

export type CalendarDayProps = {
  /** Shown above the heading: "December 2026". */
  month?: string
  days?: CalendarDayItem[]
  events?: CalendarEvent[]
  /** The id of the day on show. */
  day?: string
  onDayChange?: (id: string) => void
  /** The id of today, which gets the line for the time now. */
  todayId?: string
  /** The time now in hours, 13.25 for 13:15. Leave out to hide the line. */
  nowHour?: number
  /** The hours the timeline covers. */
  startHour?: number
  endHour?: number
  onAddEvent?: (dayId: string) => void
  onOpenEvent?: (id: string) => void
  onSearch?: () => void
}
```

Defaults, when a prop is left out:

- `CalendarDay`: `month = "December 2026"`, `days = DAYS`, `events = EVENTS`, `day = "wed"`, `todayId = "wed"`, `nowHour = 13.75`, `startHour = 8`, `endHour = 18`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CalendarDay day={day} onDayChange={setDay} events={events} onAddEvent={add} />
```

## Screen readers and touch

The week strip is a tab list; each day reads its full date and whether it has events, and the open day is marked as selected. Each event is a button that reads its title, its times, its place and how many are going. The add button names the day it adds to. Every control is at least 44 points.

## Done when

- The file exports `CalendarDay` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
