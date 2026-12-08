Build a React Native mobile app screen called `WeekCalendar`: "Week calendar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-week-calendar.json
```

It writes `components/mobile/week-calendar.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A week at a glance: the month set large with the week number, today and previous and next week buttons, a row of seven days with the open day filled, today ringed and a small bar for how booked each day is, a card summing up the open day and the next event, and an hour grid with events sized to their length in five theme colours, overlapping events side by side, a line for the time now and a floating new event button.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `WeekCalendar`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WeekDay = {
  id: string
  /** One letter for the header: "W". */
  letter: string
  date: number
  /** In full: "Wednesday 9 December". */
  label: string
}

export type WeekEvent = {
  id: string
  dayId: string
  title: string
  place?: string
  /** Hours on a 24 hour clock: 9.5 is 9:30. */
  start: number
  end: number
  /** The colour of the block, from the theme. */
  tone?: "primary" | "secondary" | "accent" | "card" | "strong"
}

export type WeekCalendarProps = {
  /** "December". */
  month?: string
  year?: string
  /** "Week 50". */
  week?: string
  days?: WeekDay[]
  events?: WeekEvent[]
  day?: string
  onDayChange?: (id: string) => void
  onPrevWeek?: () => void
  onNextWeek?: () => void
  onToday?: () => void
  todayId?: string
  /** The time now in hours. Leave out to hide the line. */
  nowHour?: number
  startHour?: number
  endHour?: number
  onOpenEvent?: (id: string) => void
  onAdd?: (dayId: string) => void
}
```

Defaults, when a prop is left out:

- `WeekCalendar`: `month = "December"`, `year = "2026"`, `week = "Week 50"`, `days = DAYS`, `events = EVENTS`, `day = "tue"`, `todayId = "tue"`, `nowHour = 11.4`, `startHour = 7`, `endHour = 19`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WeekCalendar month={…} year="2026" week={…} days={days} events={events} day={day} onDayChange={setDay} onPrevWeek={…} onNextWeek={…} onToday={…} todayId="7-tue" nowHour={…} onAdd={add} />
```

## Screen readers and touch

The days are a tab list; each reads its full date, whether it is today and how many hours are booked, and the open day is marked as selected. Each event is a button that reads its title, times and place. The week buttons and the new event button name what they do. Every control is at least 44 points.

## Done when

- The file exports `WeekCalendar` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
