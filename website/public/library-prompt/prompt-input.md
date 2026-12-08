Build a React UI component called `PromptInput`: "Prompt input".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/prompt-input.json
```

It writes `components/designlang/prompt-input.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The box an AI product asks in: a textarea that grows with the text up to a set number of lines, suggestion chips while it is empty, removable attachment chips (with a built-in file picker or your own), a small model menu, and a send button that is off while the box is empty and turns into Stop while a reply is being written. Text, attachments and model can each be controlled or left to the component.

## How it works

for the library. Enter sends, Shift+Enter starts a new line.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `PromptInput`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PromptAttachment = {
  id: string
  name: string
  /** Shown after the name: "240 KB", "3 pages". */
  detail?: string
  /** "image" draws a picture mark; anything else a page. */
  kind?: "file" | "image"
}

export type PromptModel = {
  value: string
  label: string
  /** One quiet line under the label in the menu. */
  description?: string
}

export type PromptSubmit = {
  text: string
  attachments: PromptAttachment[]
  model?: string
}

export type PromptInputProps = Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  attachments?: PromptAttachment[]
  defaultAttachments?: PromptAttachment[]
  onAttachmentsChange?: (attachments: PromptAttachment[]) => void
  /** Called by the attach button. Leave out to let the component open a file picker itself. */
  onAttach?: () => void
  /** What the built-in file picker accepts, as the accept attribute. */
  accept?: string
  models?: PromptModel[]
  model?: string
  defaultModel?: string
  onModelChange?: (model: string) => void
  /** Shown above the box while it is empty. Choosing one fills the box. */
  suggestions?: string[]
  onSubmit?: (message: PromptSubmit) => void
  /** A reply is being written: the send button becomes Stop. */
  busy?: boolean
  onStop?: () => void
  placeholder?: string
  /** The field's name for screen readers. */
  label?: string
  /** The most lines the box grows to before it scrolls. */
  maxRows?: number
  /** A quiet line under the box, such as a note on what the assistant can see. */
  footnote?: React.ReactNode
  disabled?: boolean
}
```

Defaults, when a prop is left out:

- `PromptInput`: `defaultValue = ""`, `defaultAttachments = []`, `models = []`, `suggestions = []`, `busy = false`, `placeholder = "Ask anything"`, `label = "Message"`, `maxRows = 8`, `disabled = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PromptInput models={models} defaultModel="quick" suggestions={suggestions} placeholder="Ask about bookings, patients or the rota" busy={busy} onSubmit={(message) => { setLast(message.text || `${message.attachments.le…>
<PromptInput models={models} defaultModel="writer" defaultAttachments={attached} defaultValue={…} label="Message to the writer" />
```

## Keyboard and screen readers

The textarea has a label and a description that says Enter sends and Shift+Enter starts a new line; Enter does nothing while a reply is being written or while an input method is composing. Send, Stop, Attach files and each attachment's remove button have spoken names, and removing an attachment puts focus back in the text. The model menu is Radix DropdownMenu: the trigger reads "Model: Quick", arrows move through the models, Enter chooses and Escape closes and returns focus, and the chosen model is marked checked. Sending, stopping and attaching are announced through a status message.

## Done when

- The file exports `PromptInput` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
