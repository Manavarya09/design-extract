Build a React UI component called `Checkbox`: "Checkbox".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A checkbox with checked, indeterminate and disabled states and an optional label and description. The tick draws itself in and the dash grows from the middle. CheckboxGroup puts a set in a fieldset with a legend, a hint and an error, and can keep the list of checked values.

## How it works

A checkbox with checked, indeterminate and disabled states. The tick draws itself in and the dash grows from the middle; the box presses in slightly under the pointer. With a label it renders as a row (box, label and a description). CheckboxGroup wraps a set in a fieldset with a legend, a hint and an error, and can own the list of checked values.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CheckboxGroupProps = Omit<
  React.ComponentProps<"fieldset">,
  "defaultValue" | "onChange"
> & {
  /** The group's name, read before each option. */
  legend: React.ReactNode
  /** Keeps the legend for screen readers only, e.g. under a "select all" box. */
  hideLegend?: boolean
  /** Help shown under the legend. */
  hint?: React.ReactNode
  /** When set, every box is marked invalid and this is shown under the set. */
  error?: React.ReactNode
  /** The values of the checked options, when the group owns them. */
  value?: string[]
  defaultValue?: string[]
  onValueChange?: (value: string[]) => void
  /** Given to every checkbox in the group, for forms. */
  name?: string
}

export type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root> & {
  /** With a label the box renders as a row: box, label, description. */
  label?: React.ReactNode
  description?: React.ReactNode
  /** Classes for the row (only used with a label). */
  rowClassName?: string
}
```

## Keyboard and screen readers

Built on Radix Checkbox: a button with the checkbox role that Space toggles, announced as checked, not checked or mixed. The label is tied with for/id and the description with aria-describedby. CheckboxGroup is a real fieldset, so its legend is read before each option, and its hint and error are linked to the set; an error also marks each box aria-invalid.

## Done when

- The file exports `Checkbox` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
