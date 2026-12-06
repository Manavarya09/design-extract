import * as React from "react"

import { FitnessToday, type FitnessGoal } from "../fitness-today"

const GOALS: FitnessGoal[] = [
  { id: "move", label: "Move", value: 420, goal: 600, unit: "kcal" },
  { id: "exercise", label: "Exercise", value: 24, goal: 30, unit: "min" },
  { id: "stand", label: "Stand", value: 7, goal: 12, unit: "hr" },
]

// What finishing each workout adds to the rings.
const GAIN: Record<string, { move: number; exercise: number }> = {
  run: { move: 90, exercise: 6 },
  strength: { move: 45, exercise: 4 },
}

export default function FitnessTodayDemo() {
  const [tab, setTab] = React.useState("today")
  const [day, setDay] = React.useState("sun")
  const [active, setActive] = React.useState<string | undefined>()
  const [goals, setGoals] = React.useState(GOALS)

  // Start a workout, then stop it: the rings move on by what it burned.
  const press = (id: string) => {
    if (active !== id) return setActive(id)
    setActive(undefined)
    const gain = GAIN[id]
    if (gain) setGoals((list) => list.map((g) => (g.id === "move" ? { ...g, value: g.value + gain.move } : g.id === "exercise" ? { ...g, value: g.value + gain.exercise } : g)))
  }

  return <FitnessToday goals={goals} day={day} onDayChange={setDay} activeWorkout={active} onWorkoutPress={press} tab={tab} onTabChange={setTab} />
}
