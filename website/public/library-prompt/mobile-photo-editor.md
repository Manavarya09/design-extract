Build a React Native mobile app screen called `PhotoEditor`: "Photo editor".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-photo-editor.json
```

It writes `components/mobile/photo-editor.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An editing screen built around the picture: the photograph large with a Before and After switch laid over its corner, Cancel and Save at the top with a count of changes, a row of round tools for light, contrast, warmth, grain and straighten with a dot under each one changed, and a ruler dial under them with the value set large, minus and plus buttons, and a scale that slides under a fixed needle as the value changes.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the tool icons and the drawn stand-in photograph.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `PhotoEditor`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PhotoToolId = "light" | "contrast" | "warmth" | "grain" | "crop"

export type PhotoTool = {
  id: PhotoToolId
  label: string
  min: number
  max: number
  /** Put after the value, such as "°". */
  unit?: string
}

export type PhotoEditorProps = {
  /** The address of the photograph. With none, a drawn stand-in is shown. */
  image?: string
  /** What the photograph shows, for screen readers. */
  imageLabel?: string
  /** A line under the picture, such as its name and size. */
  caption?: string
  tools?: PhotoTool[]
  tool?: PhotoToolId
  onToolChange?: (id: PhotoToolId) => void
  /** Each tool's value. A tool left out is at 0. */
  values?: Partial<Record<PhotoToolId, number>>
  onValueChange?: (id: PhotoToolId, value: number) => void
  /** How far the minus and plus buttons move the value. */
  step?: number
  /** Show the photograph as it was, with no changes. */
  showOriginal?: boolean
  onShowOriginalChange?: (original: boolean) => void
  onCancel?: () => void
  onSave?: () => void
}
```

Defaults, when a prop is left out:

- `PhotoEditor`: `imageLabel = "The photograph being edited"`, `caption = "IMG_4821 · 4032 × 3024"`, `tools = TOOLS`, `tool = "light"`, `values = { light: 24, contrast: 12, warmth: -8 }`, `step = 5`, `showOriginal = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PhotoEditor image={…} imageLabel={…} caption="Harbour, Sunday morning · 4032 × 3024" tool={tool} onToolChange={setTool} values={values} onValueChange={…} showOriginal={original} onShowOriginalChange={setOriginal} onC…>
```

## Screen readers and touch

The title is a heading. Before and After are a radio group that reports which is showing, and the photograph's description says which it is. The tools are a tab list that reports the open tool and reads each changed tool's value. The ruler is an adjustable control that reports its value, its minimum and maximum; the places on it to press are buttons that say the value they set, and minus and plus say what they change and report when they are at the end. The value is read out as it changes. Every control is at least 44 points.

## Done when

- The file exports `PhotoEditor` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
