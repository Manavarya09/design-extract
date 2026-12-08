Build a React Native mobile app screen called `PermissionPrompt`: "Permission prompt".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-permission-prompt.json
```

It writes `components/mobile/permission-prompt.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A screen shown before the phone's own notification prompt: a drawn phone with an example notification, three reasons with icons, an Allow notifications button and Not now. Once allowed it shows a confirmation and a Continue button.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `PermissionPrompt`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PermissionReason = { icon: IconName; title: string; body: string }

export type PermissionPromptProps = {
  /** The app's name, shown on the drawn notification. */
  appName?: string
  title?: string
  lede?: string
  reasons?: PermissionReason[]
  /** The words on the drawn notification: an example of what the app will send. */
  example?: { title: string; body: string }
  /** Set once the phone's own prompt has been answered yes: the buttons become one Continue button. */
  granted?: boolean
  /** Ask the phone for permission here. Its own prompt comes next. */
  onAllow?: () => void
  onSkip?: () => void
  onContinue?: () => void
}
```

Defaults, when a prop is left out:

- `PermissionPrompt`: `appName = "Harbor"`, `title = "Stay on top of your bookings"`, `reasons = REASONS`, `example = { title: "New booking", body: "Table for 4, tonight at 7:30 pm. Priya Raman." }`, `granted = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PermissionPrompt granted={granted} onAllow={…} onSkip={…} onContinue={…} />
```

## Screen readers and touch

The drawing is read as one image with the example notification's words. The reason icons are decoration and skipped. Both buttons have words and are at least 44 points tall, and the change to "Notifications are on" is announced.

## Done when

- The file exports `PermissionPrompt` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
