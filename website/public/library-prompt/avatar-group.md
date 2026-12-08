Build a React UI component called `AvatarGroup`: "Avatar group".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/avatar-group.json
```

It writes `components/designlang/avatar-group.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Avatar shows a picture and falls back to initials, in five sizes, round or square, with three tones and a status mark. AvatarGroup overlaps a few avatars and counts the rest as "+3".

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `initialsOf`, `Avatar`, `AvatarGroup`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl"

export type AvatarShape = "round" | "square"

export type AvatarStatus = "online" | "busy" | "away" | "offline"

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The person's name: read by screen readers and the source of the initials. */
  name: string
  /** A picture. Without one, or if it fails to load, the initials show. */
  src?: string
  /** Initials to use in place of the ones worked out from the name. */
  initials?: string
  size?: AvatarSize
  shape?: AvatarShape
  tone?: "neutral" | "inverted" | "accent"
  status?: AvatarStatus
}

export type AvatarGroupProps = React.ComponentProps<"div"> & {
  /** What the stack is: "Clinicians on this visit". Read before the count. */
  label: string
  /** The most avatars to show; the rest are counted. */
  max?: number
  /** How many people there are in all, when not every one is passed in. */
  total?: number
  size?: AvatarSize
  shape?: AvatarShape
  /** The colour the stack sits on, so the gaps between avatars match it. */
  surface?: "background" | "card"
}
```

Defaults, when a prop is left out:

- `Avatar`: `tone = "neutral"`
- `AvatarGroup`: `max = 4`, `size = "md"`, `shape = "round"`, `surface = "background"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Avatar name="Dr Chidi Okafor" tone="inverted" />
<Avatar name="Priya Raman" tone="accent" />
<Avatar name="Dr Elsa Lindqvist" />
<AvatarGroup label="Clinicians on this visit" size="lg" max={3} surface="card">
<AvatarGroup label="Team in today" size="sm" max={4} total={9} surface="card">
```

## Keyboard and screen readers

Each avatar is announced as an image with the person's name and, when set, their status; statuses differ by shape as well as fill, so they do not rely on colour. A group is announced with its label and the number of people, and the overflow reads as "and 3 more". Nothing takes keyboard focus.

## Done when

- The file exports `initialsOf`, `Avatar`, `AvatarGroup` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
