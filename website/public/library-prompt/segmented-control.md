Build a React UI component called `SegmentedControl`: "Segmented control".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A pill bar for picking one of two to five options, with a raised indicator that slides under the choice. Two sizes, a full-width mode, icon-only options and disabled options.

## How it works

A single choice from two to five options, drawn as a pill bar. A raised indicator slides under the chosen option (it simply jumps for people who ask for reduced motion). It follows the WAI-ARIA radio group pattern: one tab stop, the arrow keys move the choice, Home and End jump to the ends.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SegmentedOption = {
  value: string
  label: React.ReactNode
  /** An icon before the label. With `iconOnly`, give the option an aria-label. */
  icon?: React.ReactNode
  "aria-label"?: string
  disabled?: boolean
}

export type SegmentedControlProps = Omit<
  React.ComponentProps<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  options: SegmentedOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  size?: keyof typeof sizes
  /** Stretch to the container's width, options sharing it equally. */
  fullWidth?: boolean
  /** Hide the labels and show only the icons (each option needs an aria-label). */
  iconOnly?: boolean
  disabled?: boolean
  /** Sends the chosen value with a form under this name. */
  name?: string
}
```

## Keyboard and screen readers

Follows the WAI-ARIA radio group pattern: the bar is a radiogroup and each option a radio, with one tab stop on the chosen option. The arrow keys move the choice and skip disabled options, Home and End jump to the first and last. Name the bar with aria-label or aria-labelledby, and give icon-only options an aria-label.

## Done when

- The file exports `SegmentedControl` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
