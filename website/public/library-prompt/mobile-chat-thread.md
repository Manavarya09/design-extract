Build a React Native mobile app screen called `ChatThread`: "Chat thread".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-chat-thread.json
```

It writes `components/mobile/chat-thread.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A conversation with rich messages: grouped bubbles with tails, a reaction, two photographs side by side, a shared place drawn as a small map with a route and pin, a plan card with initials of who is going and Going or Can't buttons, a voice note with a waveform, a read receipt, a typing indicator, and a composer whose mic turns into send.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the drawn map, the voice note and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `ChatThread`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ChatThreadMessage = {
  id: string
  /** The words. A voice note, place or plan can carry a line of words too. */
  text?: string
  /** True for a message you sent: it sits on the right, on the brand colour. */
  mine?: boolean
  /** A day to print above this message, such as "Today". */
  day?: string
  time?: string
  /** A voice note of this many seconds. */
  voice?: number
  /** A shared place, drawn as a small map. */
  place?: { name: string; detail: string }
  /** A plan with a yes or no answer. */
  plan?: { title: string; when: string; going: string[] }
  /** Photographs, as addresses with a description each. Two are shown side by side. */
  photos?: { uri: string; label: string }[]
  /** Reactions under the bubble, already counted: "2". */
  liked?: number
}

export type ChatThreadProps = {
  name?: string
  /** The line under the name. */
  status?: string
  /** Show the dot on the picture. */
  active?: boolean
  messages?: ChatThreadMessage[]
  /** The line under your last message, such as "Delivered" or "Read 9:38". */
  receipt?: string
  /** Show the other person as typing. */
  typing?: boolean
  /** Your answer to each plan, by message id. */
  answers?: Record<string, "yes" | "no">
  onAnswer?: (id: string, answer: "yes" | "no") => void
  /** The id of the voice note that is playing. */
  playing?: string
  onPlay?: (id: string) => void
  onOpenPlace?: (id: string) => void
  placeholder?: string
  /** Called with the trimmed text. Add it to `messages` to show it. */
  onSend?: (text: string) => void
  onBack?: () => void
  onCall?: () => void
  onAttach?: () => void
}
```

Defaults, when a prop is left out:

- `ChatThread`: `name = "Noor Halvorsen"`, `status = "Active now"`, `active = true`, `messages = MESSAGES`, `receipt = "Read 9:38"`, `typing = false`, `answers = {}`, `placeholder = "Message"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ChatThread messages={messages} receipt={receipt} typing={typing} answers={answers} onAnswer={…} playing={playing} onPlay={…} onSend={send} />
```

## Screen readers and touch

Each photograph is described. The place card is a button that names the place. The plan's answers are radio buttons that name the plan and report which is picked, and the count of people going changes with your answer. The voice note's play button says how long it is and what it will do; the waveform is hidden from screen readers. The typing indicator is named, the message field is labelled with who it goes to, and every control is at least 44 points.

## Done when

- The file exports `ChatThread` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
