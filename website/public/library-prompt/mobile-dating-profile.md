Build a React Native mobile app screen called `DatingProfile`: "Dating profile".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-dating-profile.json
```

It writes `components/mobile/dating-profile.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A profile card at the top of a stack, with the next card peeking out behind: a tall photograph of a place the person loves with a panel laid over it for the first name, age, a verified mark, distance and work, prompt answers set large on their own cards, interest chips, and round pass, super like and like buttons at the foot.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `DatingProfile`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DatingProfilePrompt = {
  /** The question, such as "A perfect Sunday". */
  label: string
  answer: string
}

export type DatingProfilePerson = {
  id: string
  firstName: string
  age: number
  /** How far away, in words: "3 km away". */
  distance: string
  /** A line under the name, such as "Ceramicist in Porto". */
  about?: string
  /** The address of a photograph for the top of the card. Never a face: a place or a thing they love. Leave out for a drawn stand-in. */
  image?: string
  /** What the photograph shows, for screen readers. */
  imageLabel?: string
  verified?: boolean
  prompts?: DatingProfilePrompt[]
  interests?: string[]
}

export type DatingProfileProps = {
  title?: string
  /** The first is the open card; the next peeks out behind it. */
  people?: DatingProfilePerson[]
  onPass?: (id: string) => void
  onSuperLike?: (id: string) => void
  onLike?: (id: string) => void
  onFilter?: () => void
}
```

Defaults, when a prop is left out:

- `DatingProfile`: `title = "Discover"`, `people = PEOPLE`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DatingProfile people={people} onPass={next} onSuperLike={next} onLike={next} />
```

## Screen readers and touch

The card reads the first name, age and distance, and the photograph is named. The card behind is hidden from screen readers. The verified mark is named. Pass, super like and like are buttons named with the person's first name. Every control is at least 44 points.

## Done when

- The file exports `DatingProfile` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
