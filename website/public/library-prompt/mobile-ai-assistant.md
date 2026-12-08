Build a React Native mobile app screen called `AiAssistant`: "AI assistant".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-ai-assistant.json
```

It writes `components/mobile/ai-assistant.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A chat with an AI assistant: the model in a chip in the header, your request as a bubble, an answer in plain text with a flight search result card of three options to pick from, each with times, length, stops, price and a note on the fastest and cheapest, a follow-up with copy, retry and share, suggestion chips over the input, and an input with attach and send buttons.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `AiAssistant`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FlightOption = {
  id: string
  /** Two letters for the airline's badge. */
  code: string
  airline: string
  departs: string
  arrives: string
  /** Shown under the times: "6h 35m". */
  duration: string
  /** "Nonstop", or where it stops: "1 stop". */
  stops: string
  /** In dollars. */
  price: number
  /** A short note on the best option: "Fastest". */
  badge?: string
}

export type AssistantMessage = { id: string; role: "user" | "assistant"; text: string }

export type AiAssistantProps = {
  /** The model in use, shown in the header chip. */
  model?: string
  onModel?: () => void
  /** When the conversation started, shown above it. */
  started?: string
  /** What you asked. */
  prompt?: string
  /** The assistant's answer, before the search results. */
  reply?: string
  /** The search the assistant ran: "BOS to LIS". */
  route?: string
  /** The day searched: "Fri 18 Dec". */
  date?: string
  flights?: FlightOption[]
  /** The id of the flight picked in the results. */
  selected?: string
  onSelectFlight?: (id: string) => void
  /** What the assistant says after the results. */
  followUp?: string
  /** Messages after the first answer, oldest first. */
  more?: AssistantMessage[]
  suggestions?: string[]
  placeholder?: string
  /** Called with the text when a message is sent or a suggestion is pressed. */
  onSend?: (text: string) => void
  onAttach?: () => void
  onBack?: () => void
  onNewChat?: () => void
  onCopy?: () => void
  onRetry?: () => void
  onShare?: () => void
}
```

Defaults, when a prop is left out:

- `AiAssistant`: `model = "Atlas 4"`, `started = "Today, 9:14 am"`, `route = "BOS to LIS"`, `date = "Fri 18 Dec"`, `flights = FLIGHTS`, `more = []`, `suggestions = SUGGESTIONS`, `placeholder = "Ask Atlas anything"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<AiAssistant model={model} onModel={…} selected={selected} onSelectFlight={setSelected} more={more} onSend={send} onNewChat={…} />
```

## Screen readers and touch

The model chip names the model and says it can be changed. The flight options are radio buttons that each read the airline, times, length, stops, price and note, and the picked one is marked checked and shown with a tick as well as a fill. The send button is marked disabled until there is something to send. Every icon button is labelled, and every control is at least 44 points.

## Done when

- The file exports `AiAssistant` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
