Build a React website section called `TestimonialWall`: "Testimonial wall".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Three columns of quotes drifting upwards at different speeds, pausing under the pointer, with one quote in inverted colours.

## How it works

Written for the pack; no third-party code. Three columns of quotes that drift upwards at different speeds and pause under the pointer. Each column is rendered twice so the loop has no seam; the copy is hidden from screen readers. With reduced motion, or moving={false}, it is a still wall.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TestimonialWallItem = {
  quote: string
  name: string
  role: string
  /** One or two quotes can be picked out with the inverted colours. */
  featured?: boolean
}

export type TestimonialWallProps = {
  title?: string
  description?: string
  testimonials?: TestimonialWallItem[]
  moving?: boolean
  className?: string
}
```

## Keyboard and screen readers

A list of figures. The copies that close each loop are hidden from screen readers. With reduced motion the wall stands still and shows every quote.

## Done when

- The file exports `TestimonialWall` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
