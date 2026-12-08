Build a React Native mobile app screen called `HomeScenes`: "Home scenes".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-home-scenes.json
```

It writes `components/mobile/home-scenes.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Smart home scenes: room chips, scene tiles in two columns with the running one turned solid, the devices it sets as rows with a segmented level bar, minus and plus and the level set in bold (lights dimmed to 40%, blinds 70% open, speaker volume), and the energy used today set very large over a bar chart of the day with the latest hour picked out.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `HomeScenes`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HomeScenesRoom = { id: string; label: string }

export type HomeScenesScene = {
  id: string
  label: string
  icon: IconName
  /** A short line under the label, such as "6 devices" or "Lights off, doors locked". */
  detail: string
  /** The ids of the rooms it touches. Leave out for every room. */
  rooms?: string[]
}

export type HomeScenesDevice = {
  id: string
  name: string
  /** The id of its room. */
  room: string
  icon: IconName
  /** From 0 to 100: brightness, how far open, volume. */
  level: number
  /** What the level means, after the number: "% bright", "% open". */
  unit: string
}

export type HomeScenesEnergy = {
  /** The amount used today, such as "8.4". */
  value: string
  unit: string
  /** A line against yesterday, such as "12% less than yesterday". */
  note: string
  /** Use for each hour or block of the day, any scale; the last is now. */
  bars: number[]
  /** Labels under the chart, spread evenly: ["6 am", "Noon", "6 pm", "Now"]. */
  ticks: string[]
}

export type HomeScenesProps = {
  title?: string
  home?: string
  rooms?: HomeScenesRoom[]
  /** The id of the room shown; "all" for every room. */
  room?: string
  onRoomChange?: (id: string) => void
  scenes?: HomeScenesScene[]
  /** The id of the scene that is running. */
  scene?: string
  onSceneChange?: (id: string) => void
  devices?: HomeScenesDevice[]
  /** Called with the device and its new level, after minus or plus. */
  onLevelChange?: (id: string, level: number) => void
  energy?: HomeScenesEnergy
  onAdd?: () => void
}
```

Defaults, when a prop is left out:

- `HomeScenes`: `title = "Scenes"`, `home = "Alder House"`, `rooms = ROOMS`, `room = "all"`, `scenes = SCENES`, `scene = "movie"`, `devices = DEVICES`, `energy = ENERGY`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HomeScenes room={room} onRoomChange={setRoom} scene={scene} onSceneChange={(id) => { setScene(id) const levels = SCENES[id] ?? {} setDevices((list) => list.map((d) => (d.id in levels ? { ...d, level: levels[d.id] } :…>
```

## Screen readers and touch

The room chips are a tab list. Each scene tile is a button that reads its name, what it does and whether it is running, which is also shown with an On tag as well as colour. Each device level is a progress bar with its value in words, and minus and plus name the device and are disabled at the ends. The energy chart is an image named with the total so far. Every control is at least 44 points.

## Done when

- The file exports `HomeScenes` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
