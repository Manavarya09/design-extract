Build a React Native mobile app screen called `NowPlaying`: "Now playing".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A music player built around the cover: a large photograph with the next two covers stacked behind it, the title set large with a like button, a waveform that fills as the track plays, shuffle, previous, a large play button, next and repeat, and a foot with the speaker in use and the next track.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn covers.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Track = {
  id: string
  title: string
  artist: string
  /** Length in seconds. */
  duration: number
  /** The address of the cover photograph. With none, a drawn cover is shown. */
  image?: string
  /** What the cover shows, for screen readers. "Cover of" and the title when left out. */
  imageLabel?: string
  /** Which of the four drawn covers to show when there is no photograph. */
  cover?: 0 | 1 | 2 | 3
}

export type NowPlayingProps = {
  track?: Track
  /** Where the music comes from, shown in the header. */
  source?: string
  /** Seconds played so far. */
  elapsed?: number
  playing?: boolean
  liked?: boolean
  /** The tracks that follow. The first two peek out behind the cover, and the first is named at the foot. */
  upNext?: Track[]
  /** Where the sound is playing, shown at the foot. */
  device?: string
  onDevice?: () => void
  onQueue?: () => void
  defaultShuffle?: boolean
  defaultRepeat?: boolean
  onPlayPause?: () => void
  onPrevious?: () => void
  onNext?: () => void
  onLike?: () => void
  onShuffleChange?: (shuffle: boolean) => void
  onRepeatChange?: (repeat: boolean) => void
  /** Called with a track's id when its row under "Up next" is pressed. */
  onPickTrack?: (id: string) => void
  onClose?: () => void
  onMore?: () => void
}
```

## Screen readers and touch

Every icon button is labelled, and play, pause and like say what they will do. Shuffle and repeat are switches that report on or off, and show it with a dot as well as colour. The waveform is a progress bar that reports the position as time. The cover is described for screen readers and the covers behind it are hidden from them. The speaker and next-track buttons name what they show. Every control is at least 44 points.

## Done when

- The file exports `NowPlaying` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
