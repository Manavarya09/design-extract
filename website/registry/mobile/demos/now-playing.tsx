import * as React from "react"

import { NowPlaying } from "../now-playing"
import type { Track } from "../now-playing"

const TRACKS: Track[] = [
  { id: "low-tide", title: "Low Tide Radio", artist: "Marlo Venn", duration: 228, cover: 0 },
  { id: "paper-moons", title: "Paper Moons", artist: "The Halvards", duration: 201, cover: 1 },
  { id: "north-window", title: "North Window", artist: "Sunna Oye", duration: 254, cover: 2 },
  { id: "slow-engine", title: "Slow Engine", artist: "Marlo Venn", duration: 187, cover: 3 },
]

export default function NowPlayingDemo() {
  const [index, setIndex] = React.useState(0)
  const [elapsed, setElapsed] = React.useState(72)
  const [playing, setPlaying] = React.useState(false)
  const [liked, setLiked] = React.useState<string[]>([])
  const track = TRACKS[index]

  const go = (next: number) => {
    setIndex((next + TRACKS.length) % TRACKS.length)
    setElapsed(0)
  }

  // One second of music a second, and on to the next track at the end.
  React.useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [playing])
  React.useEffect(() => {
    if (elapsed >= track.duration) go(index + 1)
  }, [elapsed])

  return (
    <NowPlaying
      track={track}
      elapsed={elapsed}
      playing={playing}
      liked={liked.includes(track.id)}
      upNext={[1, 2, 3].map((n) => TRACKS[(index + n) % TRACKS.length])}
      onPlayPause={() => setPlaying(!playing)}
      onPrevious={() => (elapsed > 3 ? setElapsed(0) : go(index - 1))}
      onNext={() => go(index + 1)}
      onLike={() => setLiked(liked.includes(track.id) ? liked.filter((id) => id !== track.id) : [...liked, track.id])}
      onPickTrack={(id) => {
        go(TRACKS.findIndex((t) => t.id === id))
        setPlaying(true)
      }}
    />
  )
}
