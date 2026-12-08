Build a React UI component called `RadioGroup`: "Radio group".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/radio-group.json
```

It writes `components/designlang/radio-group.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

One choice from a short set, as a plain list or as cards. A card carries a title, a detail line and an optional note such as a time; the chosen card takes a darker edge. The group can show its own label, hint and error.

## How it works

One choice from a short set, in two looks: a plain list (dot, label and a description) and cards, where each option is a bordered card with a title, a detail line and an optional note at the end; the chosen card takes a darker edge.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `RadioGroup`, `RadioGroupItem`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RadioGroupVariant = "list" | "card"

export type RadioGroupProps = React.ComponentProps<typeof RadioGroupPrimitive.Root> & {
  variant?: RadioGroupVariant
  /** Names the group. Without it, pass aria-label or aria-labelledby. */
  label?: React.ReactNode
  /** Help shown under the label. */
  hint?: React.ReactNode
  /** When set, the group is marked invalid and this is shown under it. */
  error?: React.ReactNode
  /** Classes for the wrapper around the label, the options and the messages. */
  wrapperClassName?: string
}

export type RadioGroupItemProps = React.ComponentProps<
  typeof RadioGroupPrimitive.Item
> & {
  /** The option's name: the label in a list, the title on a card. */
  label?: React.ReactNode
  /** A second, quieter line. */
  description?: React.ReactNode
  /** Cards only: a short note at the end of the title line, such as "2 to 3 days". */
  aside?: React.ReactNode
  /** Classes for the row or card around the dot. */
  rowClassName?: string
}
```

Defaults, when a prop is left out:

- `RadioGroup`: `variant = "list"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<RadioGroup variant="card" name="region" label="Where the data is kept" hint="It cannot be moved later. The time is a round trip from your office in Leipzig." value={region} onValueChange={setRegion} >
<RadioGroup name="visibility" label="Who can see it" defaultValue="team">
<RadioGroup name="backup" label="If a nightly backup fails" error={…} value={backup} onValueChange={setBackup} >
<RadioGroupItem key={r.value} value={r.value} label={r.name} description={r.detail} aside={r.ping} disabled={r.soon} />
<RadioGroupItem key={v.value} value={v.value} label={v.label} description={v.detail} disabled={v.off} />
<RadioGroupItem value="me" label="Tell me" />
```

## Keyboard and screen readers

Built on Radix RadioGroup: Tab moves into the group and onto the chosen option, the arrow keys move and choose, and disabled options are skipped. The group is named by its label and described by its hint and error. On a card the whole card is the label, and the dot is named by the title and described by the detail line.

## Done when

- The file exports `RadioGroup`, `RadioGroupItem` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
