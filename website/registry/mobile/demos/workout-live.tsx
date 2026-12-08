import * as React from "react"

import { WorkoutLive, type WorkoutInterval } from "../workout-live"

const INTERVALS: WorkoutInterval[] = [
  { id: "warm", name: "Warm up", seconds: 600, zone: 2, target: "Easy, nose breathing" },
  { id: "t1", name: "Threshold", seconds: 240, zone: 4, target: "Pace 4:50 /km" },
  { id: "j1", name: "Easy jog", seconds: 90, zone: 2, target: "Pace 6:10 /km" },
  { id: "t2", name: "Threshold", seconds: 240, zone: 4, target: "Pace 4:50 /km" },
  { id: "j2", name: "Easy jog", seconds: 90, zone: 2, target: "Pace 6:10 /km" },
  { id: "t3", name: "Threshold", seconds: 240, zone: 4, target: "Pace 4:45 /km" },
  { id: "j3", name: "Easy jog", seconds: 90, zone: 2, target: "Pace 6:10 /km" },
  { id: "s1", name: "Strides", seconds: 120, zone: 5, target: "Fast and relaxed" },
  { id: "cool", name: "Cool down", seconds: 480, zone: 1, target: "Walk or easy jog" },
]

// Roughly where the heart sits in each zone.
const BEATS = [108, 128, 148, 164, 178]

export default function WorkoutLiveDemo() {
  const [current, setCurrent] = React.useState(3)
  const [remaining, setRemaining] = React.useState(168)
  const [paused, setPaused] = React.useState(false)
  const [distance, setDistance] = React.useState(5.84)
  const [tick, setTick] = React.useState(0)

  const next = () => {
    if (current >= INTERVALS.length - 1) {
      setRemaining(0)
      setPaused(true)
      return
    }
    setCurrent(current + 1)
    setRemaining(INTERVALS[current + 1].seconds)
  }

  // The clock runs down a second a second while the workout is not paused.
  React.useEffect(() => {
    if (paused) return
    const timer = setInterval(() => {
      setTick((t) => t + 1)
      setDistance((d) => d + 0.0034)
      setRemaining((r) => r - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [paused])
  React.useEffect(() => {
    if (remaining <= 0 && !paused) next()
  }, [remaining])

  const zone = INTERVALS[current].zone
  const heartRate = BEATS[zone - 1] + (tick % 5) - 2

  return (
    <WorkoutLive
      intervals={INTERVALS}
      current={current}
      remaining={remaining}
      heartRate={heartRate}
      pace={zone >= 4 ? "4:52" : "6:08"}
      distance={distance}
      paused={paused}
      onPauseChange={setPaused}
      onSkip={next}
      onEnd={() => {
        setPaused(true)
        setCurrent(0)
        setRemaining(INTERVALS[0].seconds)
        setDistance(0)
      }}
    />
  )
}
