Build a React Native mobile app screen called `LyricsPlayer`: "Lyrics player".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-lyrics-player.json
```

It writes `components/mobile/lyrics-player.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A music player where the words lead: a compact cover, title and like button at the top, then the lyrics with the lines already sung small and dim, the line playing set large and bright on a card with a marker, and the lines to come muted; pressing any line jumps to it. A scrubber with times and the play controls sit at the foot.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn cover.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `LyricsPlayer`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LyricLine = {
  id: string
  /** When the line starts, in seconds from the top of the track. */
  at: number
  text: string
}

export type LyricsPlayerProps = {
  title?: string
  artist?: string
  album?: string
  /** The address of the cover photograph. With none, a drawn cover is shown. */
  image?: string
  /** What the cover shows, for screen readers. */
  imageLabel?: string
  lines?: LyricLine[]
  /** Length in seconds. */
  duration?: number
  /** Seconds played so far. The line playing is the last one that has started. */
  elapsed?: number
  playing?: boolean
  liked?: boolean
  /** Called with a line's start, in seconds, when the line is pressed. */
  onSeek?: (seconds: number) => void
  onPlayPause?: () => void
  onPrevious?: () => void
  onNext?: () => void
  onLike?: () => void
  onShare?: () => void
  onQueue?: () => void
  onClose?: () => void
}
```

Defaults, when a prop is left out:

- `LyricsPlayer`: `title = "Hold the Line"`, `artist = "Juno Harbour"`, `album = "Night Ferry"`, `lines = LINES`, `duration = 214`, `elapsed = 27`, `playing = false`, `liked = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LyricsPlayer image={…} imageLabel={…} duration={DURATION} elapsed={elapsed} playing={playing} liked={liked} onSeek={…} onPlayPause={…} onPrevious={…} onNext={…} onLike={…} />
```

## Screen readers and touch

Each lyric line is a button that reads its words and the time it starts, and the line playing is marked as selected and read as playing, so the state never rests on size or colour alone. The scrubber is a progress bar that reports the position as time. Play and pause say what they will do, the like button says whether the song is liked, and the cover is described. Every control is at least 44 points.

## Done when

- The file exports `LyricsPlayer` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
