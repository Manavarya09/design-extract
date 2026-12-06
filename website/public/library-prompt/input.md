Build a React UI component called `Field`: "Form fields".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A field set: Field gives any control a label, a hint and an error message; Input takes an icon or unit at either end; Textarea, Checkbox, Radio group and Switch complete the set. Errors are shown with an icon, weight and a darker edge rather than colour.

## How it works

A field set: Field ties a label, a hint and an error message to whatever control sits inside it; Input (with an icon or unit at either end), Textarea, Checkbox, RadioGroup and Switch pick that wiring up by themselves.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FieldProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode
  /** Help that is always shown under the label's control. */
  hint?: React.ReactNode
  /** When set, the control is marked invalid and this replaces the hint's place. */
  error?: React.ReactNode
  /** Set after the label, e.g. "Optional". */
  note?: React.ReactNode
  required?: boolean
  disabled?: boolean
  /** For a set of controls (a RadioGroup): the label names the group instead of one control. */
  group?: boolean
  children: React.ReactNode
}

export type InputProps = React.ComponentProps<"input"> & {
  /** An icon or short text before the value, such as a search glyph or "+44". */
  leading?: React.ReactNode
  /** An icon or unit after the value, such as "min". */
  trailing?: React.ReactNode
  /** Classes for the box around the input and its adornments. */
  wrapperClassName?: string
}

export type TextareaProps = React.ComponentProps<"textarea">

export type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root> &

export type RadioGroupProps = React.ComponentProps<
  typeof RadioGroupPrimitive.Root
>

export type RadioProps = React.ComponentProps<typeof RadioGroupPrimitive.Item> &

export type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> &
```

## Keyboard and screen readers

Field connects its label with for/id and its hint and error with aria-describedby, and sets aria-invalid when there is an error. Checkbox, radio group and switch are Radix primitives: Space toggles, arrow keys move within a radio group, and each has a visible focus outline. A radio group is named by its Field label.

## Done when

- The file exports `Field` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
