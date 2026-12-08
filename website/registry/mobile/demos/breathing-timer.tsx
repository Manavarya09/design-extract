import * as React from "react"

import { BreathingTimer } from "../breathing-timer"
import type { BreathPattern } from "../breathing-timer"

const PATTERNS: BreathPattern[] = [
  {
    id: "box",
    name: "Box",
    timing: "4-4-4-4",
    phases: [
      { kind: "inhale", seconds: 4, hint: "In through the nose" },
      { kind: "hold", seconds: 4, hint: "Keep the shoulders soft" },
      { kind: "exhale", seconds: 4, hint: "Out through the mouth" },
      { kind: "hold", seconds: 4, hint: "Rest at the bottom" },
    ],
  },
  {
    id: "relax",
    name: "Relax",
    timing: "4-7-8",
    phases: [
      { kind: "inhale", seconds: 4, hint: "Quietly, through the nose" },
      { kind: "hold", seconds: 7, hint: "Hold without strain" },
      { kind: "exhale", seconds: 8, hint: "A long, slow sigh out" },
    ],
  },
  {
    id: "coherent",
    name: "Coherent",
    timing: "5-5",
    phases: [
      { kind: "inhale", seconds: 5, hint: "Fill from the belly up" },
      { kind: "exhale", seconds: 5, hint: "Let it fall away" },
    ],
  },
]

const ROUNDS = 6

export default function BreathingTimerDemo() {
  const [pattern, setPattern] = React.useState("box")
  const [at, setAt] = React.useState({ round: 3, phase: 0, second: 2 })
  const [running, setRunning] = React.useState(false)
  const phases = (PATTERNS.find((p) => p.id === pattern) ?? PATTERNS[0]).phases

  // One second a tick: on to the next phase, the next round, and a stop at the end.
  React.useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      setAt((a) => {
        if (a.second + 1 < phases[a.phase].seconds) return { ...a, second: a.second + 1 }
        if (a.phase + 1 < phases.length) return { ...a, phase: a.phase + 1, second: 0 }
        if (a.round < ROUNDS) return { round: a.round + 1, phase: 0, second: 0 }
        setRunning(false)
        return { round: 1, phase: 0, second: 0 }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [running, pattern])

  return (
    <BreathingTimer
      patterns={PATTERNS}
      pattern={pattern}
      onPatternChange={(id) => {
        setPattern(id)
        setAt({ round: 1, phase: 0, second: 0 })
      }}
      phase={at.phase}
      second={at.second}
      round={at.round}
      rounds={ROUNDS}
      running={running}
      onStartPause={() => setRunning(!running)}
      onReset={() => {
        setRunning(false)
        setAt({ round: 1, phase: 0, second: 0 })
      }}
    />
  )
}
