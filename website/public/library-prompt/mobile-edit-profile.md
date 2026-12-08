Build a React Native mobile app screen called `EditProfile`: "Edit profile".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-edit-profile.json
```

It writes `components/mobile/edit-profile.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Cancel and Save in the header, with Save off until something changes. Below are the picture with Change photo, fields for name, username and bio, and a link row; the username says whether it is available and the bio counts its characters against a limit.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `EditProfile`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EditProfileValues = { name: string; username: string; bio: string }

export type EditProfileProps = {
  /** What the fields start with. Save stays off until something differs from this. */
  initial?: EditProfileValues
  /** The most characters the bio may have. */
  bioLimit?: number
  /** The link shown in the last row, such as a website. Leave out to show "Add a link". */
  link?: string
  /**
   * What the server says about the typed username. The screen checks the
   * shape itself (3 to 20 letters, numbers, dots or underscores) and only
   * shows this once the shape is right.
   */
  usernameStatus?: "checking" | "available" | "taken"
  /** Called with each new username whose shape is right, so the caller can look it up. */
  onUsernameChange?: (username: string) => void
  /** Show Save as waiting, and stop a second press. */
  saving?: boolean
  onSave?: (values: EditProfileValues) => void
  onCancel?: () => void
  onChangePhoto?: () => void
  onEditLink?: () => void
}
```

Defaults, when a prop is left out:

- `EditProfile`: `bioLimit = 160`, `link = "noorhale.example"`, `saving = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<EditProfile usernameStatus={status} saving={saving} onUsernameChange={…} onSave={…} />
```

## Screen readers and touch

Every field is labelled for screen readers. The line about the username and the message for a bio that is too long are announced when they appear, and the counter is read as characters left. Save reports when it is disabled or busy, and every control is at least 44 points tall.

## Done when

- The file exports `EditProfile` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
