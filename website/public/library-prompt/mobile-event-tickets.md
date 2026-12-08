Build a React Native mobile app screen called `EventTickets`: "Event tickets".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-event-tickets.json
```

It writes `components/mobile/event-tickets.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A ticket wallet for a concert: a large ticket with an Admit one tag, the act set big over drawn sound rings, the date, doors and show times, the venue, gate, section, row and seat in a strip of labelled cells, a perforated tear line with notches cut from both edges, a drawn square entry code beside the holder and ticket number, an Add to wallet button, and the other tickets below as compact cards with a date block.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the code, the sound rings and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `EventTickets`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EventTicket = {
  id: string
  /** Who is playing, set big on the ticket: "The Hollow Pines". */
  event: string
  /** A line under it, such as the tour's name. */
  subtitle?: string
  /** Long, for the open ticket: "Sat 14 March". */
  date: string
  /** Short, for the date block on the small cards. */
  day: string
  month: string
  /** When the doors open and the show starts. */
  doors: string
  start: string
  venue: string
  city: string
  /** The kind of ticket, such as "Seated" or "Standing". */
  kind: string
  gate: string
  section: string
  row: string
  seat: string
  holder: string
  /** The ticket's number. The drawn code is made from it, the same way every time. */
  reference: string
}

export type EventTicketsProps = {
  title?: string
  /** The open one is drawn as the ticket; the rest sit below it as small cards. */
  tickets?: EventTicket[]
  ticket?: string
  onTicketChange?: (id: string) => void
  /** Show the open ticket as already in the wallet. */
  inWallet?: boolean
  onAddToWallet?: () => void
  onBack?: () => void
  onMore?: () => void
}
```

Defaults, when a prop is left out:

- `EventTickets`: `title = "Tickets"`, `tickets = TICKETS`, `inWallet = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<EventTickets ticket={ticket} onTicketChange={setTicket} inWallet={…} onAddToWallet={…} onBack={…} />
```

## Screen readers and touch

The act's name is a heading. The entry code is an image named with the ticket number, and the tear line and the rings are hidden from screen readers. Each other ticket is a button that reads the act, date and venue. The wallet button reports when the ticket is already added. Every control is at least 44 points.

## Done when

- The file exports `EventTickets` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
