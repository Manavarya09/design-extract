Build a React Native mobile app screen called `WeatherToday`: "Weather today".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-weather-today.json
```

It writes `components/mobile/weather-today.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The weather for one place: the temperature set huge beside a drawn sky of sun, cloud and rain, the high, low and feels-like, a Celsius and Fahrenheit switch, an hourly strip that scrolls sideways with the hour now as a dark pill, seven days with bars across the week's range and a dot for the temperature now, and tiles for air quality, wind with a drawn dial and the UV index.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the drawn sky, the wind dial and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `WeatherToday`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Sky = "sun" | "partly" | "cloud" | "rain" | "moon"

export type WeatherHour = {
  /** "Now", "15:00". */
  time: string
  sky: Sky
  /** Degrees Celsius. */
  temp: number
  /** Chance of rain from 0 to 1, shown when it is 0.2 or more. */
  rain?: number
}

export type WeatherDay = {
  id: string
  /** "Today", "Wed". */
  name: string
  sky: Sky
  /** Degrees Celsius. */
  low: number
  high: number
  rain?: number
}

export type WeatherTodayProps = {
  place?: string
  /** "Tuesday 8 December". */
  date?: string
  /** Degrees Celsius; the screen converts them for Fahrenheit. */
  temp?: number
  sky?: Sky
  /** "Partly cloudy". */
  condition?: string
  high?: number
  low?: number
  feelsLike?: number
  /** One line about the day ahead. */
  outlook?: string
  unit?: "c" | "f"
  onUnitChange?: (unit: "c" | "f") => void
  hours?: WeatherHour[]
  days?: WeatherDay[]
  /** The air quality index, 0 to 250. */
  air?: number
  airNote?: string
  /** Kilometres an hour, and the direction it blows from, in degrees from north. */
  wind?: number
  gusts?: number
  windFrom?: number
  uv?: number
  onMenu?: () => void
}
```

Defaults, when a prop is left out:

- `WeatherToday`: `place = "Porto"`, `date = "Tuesday 8 December"`, `temp = 14`, `sky = "partly"`, `condition = "Partly cloudy"`, `high = 17`, `low = 9`, `feelsLike = 12`, `outlook = "Showers from 4 pm, clearing by 7 pm. A dry, bright weekend."`, `unit = "c"`, `hours = HOURS`, `days = DAYS`, `air = 32`, `airNote = "Clean air. Fine for a long run by the river."`, `wind = 18`, `gusts = 31`, `windFrom = 315`, `uv = 3`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WeatherToday place="Porto" date="Tuesday 8 December" temp={14} sky="partly" condition="Partly cloudy" high={17} low={9} feelsLike={12} outlook="Showers from 4 pm, clearing by 7 pm. A dry, bright weekend." unit={unit}…>
```

## Screen readers and touch

The temperature reads its degrees and the sky in words. Each hour and each day reads its time, sky, temperatures and chance of rain. The unit switch is a radio group with the chosen unit marked. The air quality scale, the wind dial and the UV bar each read their value in words. Every control is at least 44 points.

## Done when

- The file exports `WeatherToday` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
