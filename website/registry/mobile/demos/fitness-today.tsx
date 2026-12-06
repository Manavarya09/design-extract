import * as React from "react"

import { FitnessToday, type FitnessDay, type FitnessGoal } from "../fitness-today"

const BASE = [
  { id: "move", label: "Move", goal: 600, unit: "kcal" },
  { id: "exercise", label: "Exercise", goal: 30, unit: "min" },
  { id: "stand", label: "Stand", goal: 12, unit: "hr" },
]

const WEEK: FitnessDay[] = [
  { id: "mon", short: "M", name: "Monday", rings: [1.05, 1.2, 0.92] },
  { id: "tue", short: "T", name: "Tuesday", rings: [0.7, 0.5, 0.84] },
  { id: "wed", short: "W", name: "Wednesday", rings: [1.1, 1, 1] },
  { id: "thu", short: "T", name: "Thursday", rings: [0.45, 0.3, 0.6] },
  { id: "fri", short: "F", name: "Friday", rings: [0.9, 1, 0.75] },
  { id: "sat", short: "S", name: "Saturday", rings: [1, 0.87, 1] },
  { id: "sun", short: "S", name: "Sunday", rings: [0.81, 0.8, 0.58] },
]

const DATES: Record<string, string> = { mon: "Monday, 30 November", tue: "Tuesday, 1 December", wed: "Wednesday, 2 December", thu: "Thursday, 3 December", fri: "Friday, 4 December", sat: "Saturday, 5 December", sun: "Sunday, 6 December" }

export default function FitnessTodayDemo() {
  const [tab, setTab] = React.useState("today")
  const [day, setDay] = React.useState("sun")
  const [week, setWeek] = React.useState(WEEK)
  const picked = week.find((d) => d.id === day)!
  const goals: FitnessGoal[] = BASE.map((g, i) => ({ ...g, value: Math.round(picked.rings[i] * g.goal) }))

  // A workout adds 90 kcal and 15 minutes to today.
  const start = () => {
    setDay("sun")
    setWeek((list) => list.map((d) => (d.id === "sun" ? { ...d, rings: [d.rings[0] + 0.15, d.rings[1] + 0.5, d.rings[2]] } : d)))
  }

  return <FitnessToday title={day === "sun" ? "Today" : picked.name} date={DATES[day]} goals={goals} week={week} day={day} onDayChange={setDay} onStartWorkout={start} tab={tab} onTabChange={setTab} />
}
