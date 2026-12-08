Build a React UI component called `Toaster`: "Toast".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/toast.json
```

It writes `components/designlang/toast.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Short messages that stack in a corner and leave on their own: plain, success and problem kinds told apart by icon and wording, each with an optional action such as Undo and a close button. Fired from anywhere with toast().

## How it works

Put one <Toaster /> in the app and call toast() from anywhere. `ToastCard` is one message as plain markup, for a still picture.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `toast`, `useToast`, `ToastCard`, `Toaster`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ToastVariant = "plain" | "success" | "problem"

export type ToastOptions = {
  title: React.ReactNode
  description?: React.ReactNode
  variant?: ToastVariant
  /** One button, such as Undo. `altText` says how else to do it, for screen readers. */
  action?: { label: string; onClick: () => void; altText?: string }
  /** Milliseconds on screen. Problems stay twice as long unless you set this. */
  duration?: number
}

export type ToastCardProps = Omit<React.ComponentProps<"div">, "title"> &

export type ToasterProps = {
  /** What screen readers call each message and the stack. */
  label?: string
  closeLabel?: string
  /** Default time on screen, in milliseconds. */
  duration?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `ToastCard`: `variant = "plain"`, `closeLabel = "Dismiss"`
- `Toaster`: `label = "Notification"`, `closeLabel = "Dismiss"`, `duration = 5000`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ToastCard title="Reminder scheduled" description="Amara Nwosu gets a text on Wed 13 May at 09:00." />
<ToastCard variant="problem" title="Text not delivered" description="The carrier rejected the number for Tomas Lindqvist." actionLabel="Edit number" />
<ToastCard variant="success" title="Visit moved to 11:30" description="Dr Okafor, Room 2. Amara has been sent the new time." actionLabel="Undo" />
<Toaster />
```

## Keyboard and screen readers

Built on Radix Toast: each message is announced to screen readers, problems at once, without moving focus. F8 jumps to the stack, the timer pauses on hover and focus, Escape or a swipe dismisses, and the action carries a longer spoken description.

## Done when

- The file exports `toast`, `useToast`, `ToastCard`, `Toaster` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
