Build a React Native mobile app screen called `Welcome`: "Welcome".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A first-run tour: a tall accent panel holding a drawing for each page made of layered cards with tilt and shadow (a day of bookings, two reminder texts and a reply, a week's chart with a floating figure), a skip button, page dots that stretch for the open page, a large heading and body, back and next buttons that turn into Get started, and a sign-in link. A photograph can take the drawing's place.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WelcomePage = {
  title: string
  body: string
  /** Which drawn picture goes with this page. */
  art: "schedule" | "reminders" | "chart"
  /** The address of a photograph to show in place of the drawing. */
  image?: string
  /** What the photograph shows, for screen readers. Left out, the photograph is treated as decoration, as the drawing is. */
  imageLabel?: string
}

export type WelcomeProps = {
  /** The app's name, shown beside the mark. */
  appName?: string
  pages?: WelcomePage[]
  /** The page shown first, counted from 0. */
  initialPage?: number
  onPageChange?: (page: number) => void
  onGetStarted?: () => void
  onSignIn?: () => void
}
```

## Screen readers and touch

The drawings are decoration and are hidden from screen readers, since the heading and body say the same thing; a photograph given a description is read instead. The heading is announced when the page changes and the dots read as "Page 2 of 3". Skip, back and next are named, and every control is at least 44 points.

## Done when

- The file exports `Welcome` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
