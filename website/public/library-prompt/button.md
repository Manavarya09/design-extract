Build a React UI component called `Button`: "Button".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Six looks and four sizes, with a loading state that keeps the button's width, icons before or after the label, and an icon-only form.

## How it works

library, no third-party code. Six looks, four sizes, a loading state that keeps the button's width, and slots for an icon before or after the label.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ButtonProps = React.ComponentProps<"button"> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  /** Shows a spinner over the label and stops clicks. The width does not change. */
  loading?: boolean
  /** What a screen reader hears while loading. */
  loadingLabel?: string
  leading?: React.ReactNode
  trailing?: React.ReactNode
  /** Renders the child element (a link, say) with the button's look. */
  asChild?: boolean
}
```

## Keyboard and screen readers

A loading button is marked busy and cannot be pressed twice; its label changes to say what is happening. Icon-only buttons need an aria-label. With asChild the styles go on your own link, so a link stays a link.

## Done when

- The file exports `Button` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
