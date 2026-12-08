import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { LyricsPlayer } from "../lyrics-player"

const DURATION = 214

export default function LyricsPlayerDemo() {
  const [elapsed, setElapsed] = React.useState(27)
  const [playing, setPlaying] = React.useState(false)
  const [liked, setLiked] = React.useState(true)

  // One second of music a second, back to the top at the end.
  React.useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setElapsed((s) => (s + 1 >= DURATION ? 0 : s + 1)), 1000)
    return () => clearInterval(timer)
  }, [playing])

  return (
    <LyricsPlayer
      image={photo("pier", true)}
      imageLabel={photoAlt("pier")}
      duration={DURATION}
      elapsed={elapsed}
      playing={playing}
      liked={liked}
      onSeek={(s) => {
        setElapsed(s)
        setPlaying(true)
      }}
      onPlayPause={() => setPlaying(!playing)}
      onPrevious={() => setElapsed(0)}
      onNext={() => setElapsed(0)}
      onLike={() => setLiked(!liked)}
    />
  )
}
