Build a React UI component called `Drawer`: "Drawer".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/drawer.json
```

It writes `components/designlang/drawer.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sheet that comes in from the right on wide screens and from the bottom on a phone, with a fixed header, a scrolling body and a footer that stays in view.

## How it works

A sheet that sits against the right edge from `sm` up and rises from the bottom on a phone. The header and footer stay put while the body scrolls. `DrawerPanel` and its parts also render alone, as a still picture.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Drawer`, `DrawerTrigger`, `DrawerClose`, `DrawerPanel`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DrawerPanelProps = React.ComponentProps<"div"> & {
  closeLabel?: string
}

export type DrawerContentProps = Omit<
  React.ComponentProps<typeof DialogPrimitive.Content>,
  "asChild"
> &
```

Defaults, when a prop is left out:

- `DrawerPanel`: `closeLabel = "Close"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Drawer open={open} onOpenChange={setOpen}>
<DrawerClose asChild>
<DrawerPanel>
<DrawerContent // The rows open the drawer themselves, so send focus back to the one used. onCloseAutoFocus={…} >
<DrawerHeader className="flex items-center gap-3.5">
<DrawerTitle className="truncate">
<DrawerDescription>
<DrawerBody>
<DrawerFooter>
```

## Keyboard and screen readers

Built on Radix Dialog: focus is kept inside the sheet while it is open, Escape or a click outside closes it, and focus returns to the control that opened it. The title names the sheet for screen readers and the close button has a label.

## Done when

- The file exports `Drawer`, `DrawerTrigger`, `DrawerClose`, `DrawerPanel`, `DrawerContent`, `DrawerHeader`, `DrawerTitle`, `DrawerDescription`, `DrawerBody`, `DrawerFooter` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
