Build a React UI component called `Select`: "Select".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/select.json
```

It writes `components/designlang/select.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A select for picking one option from a list: a trigger, groups with labels, a check on the chosen item and an optional description line under each option. Two sizes.

## How it works

The list's look is also exported as plain markup (SelectPanel, SelectOptionView) so it can be drawn without the trigger.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Select`, `SelectItem`, `SelectGroup`, `SelectSeparator`, `SelectPanel`, `SelectLabelView`, `SelectSeparatorView`, `SelectOptionView`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SelectProps = Omit<RootProps, "children"> & {
  /** SelectItem, SelectGroup and SelectSeparator elements. */
  children: React.ReactNode
  placeholder?: string
  size?: "sm" | "md"
  id?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  /** Classes for the trigger. */
  className?: string
  /** Classes for the open list. */
  contentClassName?: string
}

export type SelectItemProps = Omit<
  React.ComponentProps<typeof SelectPrimitive.Item>,
  "children"
> & {
  /** The option's label; also what the trigger shows once chosen. */
  children: React.ReactNode
  /** A second, quieter line under the label. */
  description?: React.ReactNode
}

export type SelectGroupProps = React.ComponentProps<
  typeof SelectPrimitive.Group
> & { label: React.ReactNode }

export type SelectOptionViewProps = React.ComponentProps<"div"> & {
  selected?: boolean
  highlighted?: boolean
  disabled?: boolean
  description?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `Select`: `placeholder = "Choose"`, `size = "md"`
- `SelectOptionView`: `selected = false`, `highlighted = false`, `disabled = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Select id="demo-clinician" value={clinician} onValueChange={setClinician} placeholder="Choose a clinician" >
<Select id="demo-length" value={length} onValueChange={setLength}>
<Select id="demo-room" placeholder="Any free room">
<SelectItem key={p.value} value={p.value} description={p.detail} disabled={p.away}>
<SelectItem key={l.value} value={l.value} description={l.detail}>
<SelectItem value="1">
<SelectGroup label={group.group}>
<SelectSeparator />
<SelectPanel className="mt-1.5">
<SelectLabelView>
<SelectSeparatorView />
<SelectOptionView selected description="Next free Tue 12 May, 09:30">
<SelectOptionView description="Next free Thu 14 May, 14:00">
<SelectOptionView disabled description="On leave until 1 June">
```

## Keyboard and screen readers

Built on Radix Select: the trigger opens with Enter, Space or the arrow keys, arrows and typing move through the options, Enter chooses and Escape closes and returns focus. Options are announced with listbox semantics and the chosen one is marked selected.

## Done when

- The file exports `Select`, `SelectItem`, `SelectGroup`, `SelectSeparator`, `SelectPanel`, `SelectLabelView`, `SelectSeparatorView`, `SelectOptionView` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
