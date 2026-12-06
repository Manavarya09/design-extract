Build a React UI component called `DropdownMenu`: "Dropdown menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A menu that opens from a button: items with icons and shortcut hints, labels, separators, checkbox items, a radio group, submenus and a danger item marked by wording and weight rather than colour.

## How it works

Items with icons and shortcut hints, labels, separators, checkbox items, a radio group, submenus and a danger item marked by weight, not colour. The active item is inverted. Inside `DropdownMenuPanel` the same parts render as plain markup: a still picture of the open menu.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DropdownMenuItemProps = React.ComponentProps<typeof MenuPrimitive.Item> &

export type DropdownMenuCheckboxItemProps = React.ComponentProps<typeof MenuPrimitive.CheckboxItem> &

export type DropdownMenuRadioItemProps = React.ComponentProps<typeof MenuPrimitive.RadioItem> &

export type DropdownMenuSubTriggerProps = React.ComponentProps<typeof MenuPrimitive.SubTrigger> &
```

## Keyboard and screen readers

Built on Radix DropdownMenu: Enter, Space or Down opens it, the arrow keys move, Right and Left open and close a submenu, typing jumps to an item, Escape closes and returns focus to the button. Checkbox and radio items announce their state.

## Done when

- The file exports `DropdownMenu` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
