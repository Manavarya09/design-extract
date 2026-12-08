Build a React UI component called `AiThread`: "AI thread".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/ai-thread.json
```

It writes `components/designlang/ai-thread.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A conversation between a person and an assistant: user messages in bubbles, assistant replies as plain paragraphs and lists beside a small mark, a reply that is still arriving with a caret, a foldable "Thought for 6s" step listing what the assistant did, and actions under each reply: copy, regenerate on the latest one, and good and bad.

## How it works

Screen readers hear one message when a reply starts and the whole reply once it is finished, never every word as it arrives.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `AiThread`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `card-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ThreadReasoning = {
  /** The steps, in order: "Read 412 visits from April". */
  steps: string[]
  /** How long the thinking took, in seconds. */
  seconds: number
  /** Still thinking: the label says so and the seconds keep counting. */
  active?: boolean
}

export type ThreadMessage = {
  id: string
  role: "user" | "assistant"
  /** Plain text. A blank line starts a new paragraph; lines that start "- " become a list. */
  content: string
  /** Shown beside the name: "09:41". */
  time?: string
  /** The reply is still arriving. */
  streaming?: boolean
  reasoning?: ThreadReasoning
  /** Set it to control the thumbs; leave it out to let the thread keep it. */
  feedback?: "good" | "bad" | null
}

export type AiThreadProps = Omit<React.ComponentProps<"section">, "children"> & {
  messages: ThreadMessage[]
  assistantName?: string
  userName?: string
  /** A small mark for the assistant. Defaults to a drawn spark. */
  assistantMark?: React.ReactNode
  onCopy?: (message: ThreadMessage) => void
  /** Offered on the latest reply only. */
  onRegenerate?: (message: ThreadMessage) => void
  onFeedback?: (message: ThreadMessage, value: "good" | "bad" | null) => void
  /** The name of the whole conversation for screen readers. */
  label?: string
}
```

Defaults, when a prop is left out:

- `AiThread`: `assistantName = "Assistant"`, `userName = "You"`, `assistantMark = spark`, `label = "Conversation"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<AiThread label="Conversation about April no-shows" assistantName="Harbor" messages={messages} onRegenerate={…} />
```

## Keyboard and screen readers

Each message starts with a heading that names who wrote it, so a screen reader can jump between messages. The reply being written is aria-busy, and nothing is read out word by word: a status message says the assistant is writing when a reply starts, then reads the whole reply once it is finished. The thinking step is a button with aria-expanded that shows and hides its list of steps. Copy, Regenerate, Good reply and Bad reply have spoken names, the thumbs are toggle buttons with aria-pressed, and copying and feedback are announced. The caret blinks only for people who have not asked for reduced motion.

## Done when

- The file exports `AiThread` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
