Build a React Native mobile app screen called `PodcastPlayer`: "Podcast player".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-podcast-player.json
```

It writes `components/mobile/podcast-player.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A podcast episode player: the show art beside the episode title set large, the chapter under way named over a scrubber split into one segment per chapter, elapsed and remaining time that follows the speed, a speed chip, back 15, a large play button, forward 30 and a sleep timer, and a chapter list on a raised card with start times, the current chapter highlighted with a level meter, and earlier chapters dimmed.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons, the skip marks and the drawn show art.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `PodcastPlayer`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PodcastChapter = {
  id: string
  title: string
  /** Where it starts, in seconds from the beginning. */
  start: number
}

export type PodcastPlayerProps = {
  show?: string
  title?: string
  /** A line above the title, such as the episode number and date. */
  eyebrow?: string
  /** The address of the show art. With none, drawn art is shown. */
  image?: string
  /** What the art shows, for screen readers. */
  imageLabel?: string
  /** Length in seconds. */
  duration?: number
  chapters?: PodcastChapter[]
  /** Seconds played so far. */
  elapsed?: number
  playing?: boolean
  onPlayPause?: () => void
  /** Called with the second to jump to: from a chapter, or a skip. */
  onSeek?: (seconds: number) => void
  speeds?: number[]
  defaultSpeed?: number
  onSpeedChange?: (speed: number) => void
  /** The sleep timer choices in minutes; 0 means the end of the episode. */
  sleepOptions?: number[]
  onSleepChange?: (minutes: number | null) => void
  onClose?: () => void
  onMore?: () => void
}
```

Defaults, when a prop is left out:

- `PodcastPlayer`: `show = "Keepers of the Coast"`, `title = "The last keeper of Skerrow Light"`, `eyebrow = "Episode 48 · 3 Dec"`, `imageLabel = "Show art"`, `duration = 3184`, `chapters = CHAPTERS`, `elapsed = 1118`, `playing = false`, `speeds = [1, 1.25, 1.5, 2, 0.8]`, `defaultSpeed = 1`, `sleepOptions = [15, 30, 45, 0]`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PodcastPlayer image={…} imageLabel={…} duration={DURATION} elapsed={elapsed} playing={playing} onPlayPause={…} onSeek={setElapsed} defaultSpeed={speed} onSpeedChange={setSpeed} />
```

## Screen readers and touch

The episode title and the chapter list title are headings. The scrubber is a progress bar that reports the time and the chapter. Back 15, forward 30 and play say what they do; the speed and sleep timer buttons read their setting and say they change it, and the sleep timer reports when it is on. Each chapter is a button that reads its number, title and start time, and says when it is playing. The art is described and the drawn meter is hidden from screen readers. Every control is at least 44 points.

## Done when

- The file exports `PodcastPlayer` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
