import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { PodcastPlayer } from "../podcast-player"

const DURATION = 3184

export default function PodcastPlayerDemo() {
  const [elapsed, setElapsed] = React.useState(1118)
  const [playing, setPlaying] = React.useState(false)
  const [speed, setSpeed] = React.useState(1)

  // Plays at the chosen speed, and stops at the end.
  React.useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setElapsed((s) => Math.min(DURATION, s + speed)), 1000)
    return () => clearInterval(timer)
  }, [playing, speed])
  React.useEffect(() => {
    if (elapsed >= DURATION) setPlaying(false)
  }, [elapsed])

  return (
    <PodcastPlayer
      image={photo("turntable", true)}
      imageLabel={`Show art: ${photoAlt("turntable")}`}
      duration={DURATION}
      elapsed={elapsed}
      playing={playing}
      onPlayPause={() => setPlaying(!playing)}
      onSeek={setElapsed}
      defaultSpeed={speed}
      onSpeedChange={setSpeed}
    />
  )
}
