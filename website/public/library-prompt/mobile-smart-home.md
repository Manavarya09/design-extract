Build a React Native mobile app screen called `SmartHome`: "Smart home".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-smart-home.json
```

It writes `components/mobile/smart-home.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A smart home screen built around one dial: a room picker, a 270 degree thermostat with tick marks, the set temperature set large in the middle, a marker for the room's temperature and large minus and plus buttons, the room's devices as tiles that turn dark when switched on, and a row of scenes.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the dial and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `SmartHome`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SmartHomeRoom = { id: string; label: string }

export type SmartHomeDevice = {
  id: string
  name: string
  /** The id of the room it is in. */
  room: string
  on: boolean
  /** What to say under the name while it is on, such as "60% bright". Off reads "Off". */
  detail?: string
  icon?: IconName
}

export type SmartHomeScene = { id: string; label: string; icon: IconName }

export type SmartHomeThermostat = {
  label: string
  /** The temperature it is set to. */
  target: number
  /** The temperature the room is at now. */
  current: number
  min?: number
  max?: number
  /** How far one press of minus or plus moves the target. */
  step?: number
}

export type SmartHomeProps = {
  greeting?: string
  /** The home's name, as the screen's title. */
  home?: string
  rooms?: SmartHomeRoom[]
  /** The id of the room whose devices are shown. */
  room?: string
  onRoomChange?: (id: string) => void
  devices?: SmartHomeDevice[]
  /** Called with the device's id and the state its switch was moved to. */
  onDeviceChange?: (id: string, on: boolean) => void
  thermostat?: SmartHomeThermostat
  /** Called with the new target after minus or plus. */
  onTargetChange?: (target: number) => void
  scenesTitle?: string
  scenes?: SmartHomeScene[]
  /** The id of the scene that is running, if any. */
  scene?: string
  onSceneChange?: (id: string) => void
  onAdd?: () => void
}
```

Defaults, when a prop is left out:

- `SmartHome`: `greeting = "Good evening"`, `home = "Juniper Lane"`, `rooms = ROOMS`, `room = "living"`, `devices = DEVICES`, `thermostat = THERMOSTAT`, `scenesTitle = "Scenes"`, `scenes = SCENES`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SmartHome room={room} onRoomChange={setRoom} devices={devices} onDeviceChange={(id, on) => { setScene(undefined) setDevices((list) => list.map((d) => (d.id === id ? { ...d, on } : d))) }} thermostat={…} onTargetChang…>
```

## Screen readers and touch

The dial is an adjustable control whose value reads the set and current temperatures, and the new temperature is announced. Minus and plus name the temperature they will set and are disabled at the ends. The room picker is a tab list. Each device tile is a switch that reads its name and whether it is on, and shows it with a drawn toggle as well as colour. Scenes report which one is running. Every control is at least 44 points.

## Done when

- The file exports `SmartHome` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
