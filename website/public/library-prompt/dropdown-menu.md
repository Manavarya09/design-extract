Build a React UI component called `DropdownMenu`: "Dropdown menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/dropdown-menu.json
```

It writes `components/designlang/dropdown-menu.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A menu that opens from a button: items with icons and shortcut hints, labels, separators, checkbox items, a radio group, submenus and a danger item marked by wording and weight rather than colour.

## How it works

The active item is inverted. Inside `DropdownMenuPanel` the same parts render as plain markup: a still picture of the open menu.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuGroup`, `DropdownMenuContent`, `DropdownMenuPanel`, `DropdownMenuItem`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuLabel`, `DropdownMenuSeparator`, `DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DropdownMenuItemProps = React.ComponentProps<typeof MenuPrimitive.Item> &

export type DropdownMenuCheckboxItemProps = React.ComponentProps<typeof MenuPrimitive.CheckboxItem> &

export type DropdownMenuRadioItemProps = React.ComponentProps<typeof MenuPrimitive.RadioItem> &

export type DropdownMenuSubTriggerProps = React.ComponentProps<typeof MenuPrimitive.SubTrigger> &
```

Defaults, when a prop is left out:

- `DropdownMenuContent`: `sideOffset = 6`, `align = "start"`, `collisionPadding = 8`
- `DropdownMenuItem`: `danger = false`
- `DropdownMenuSubContent`: `sideOffset = 8`, `alignOffset = -6`, `collisionPadding = 8`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DropdownMenu>
<DropdownMenuTrigger aria-label={…} className={…} >
<DropdownMenuTrigger className={…} >
<DropdownMenuContent align="end">
<DropdownMenuContent align="end" className="w-64">
<DropdownMenuPanel className="w-64">
<DropdownMenuItem icon={…} shortcut="Enter">
<DropdownMenuItem danger icon={…} shortcut="Del">
<DropdownMenuItem icon={…}>
<DropdownMenuCheckboxItem checked={text} onCheckedChange={onText} onSelect={…}>
<DropdownMenuRadioGroup value={room} onValueChange={onRoom}>
<DropdownMenuRadioItem value="Room 1">
<DropdownMenuRadioItem value="Room 3" shortcut="Free">
<DropdownMenuRadioItem value="day" shortcut="D" onSelect={…}>
```

## Keyboard and screen readers

Built on Radix DropdownMenu: Enter, Space or Down opens it, the arrow keys move, Right and Left open and close a submenu, typing jumps to an item, Escape closes and returns focus to the button. Checkbox and radio items announce their state.

## Done when

- The file exports `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuGroup`, `DropdownMenuContent`, `DropdownMenuPanel`, `DropdownMenuItem`, `DropdownMenuCheckboxItem`, `DropdownMenuRadioGroup`, `DropdownMenuRadioItem`, `DropdownMenuLabel`, `DropdownMenuSeparator`, `DropdownMenuSub`, `DropdownMenuSubTrigger`, `DropdownMenuSubContent` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
