import * as React from "react"

import { HabitTracker, type Habit } from "../habit-tracker"

const HISTORY = Array.from({ length: 119 }, (_, i) => {
  const n = (i * 7919 + 13) % 101
  return Math.max(0, Math.min(4, Math.round((i / 119) * 2.6 + (n % 5) * 0.5 - 0.6 + (i % 7 === 5 ? -1.2 : 0))))
})

const HABITS: Habit[] = [
  { id: "read", title: "Read", detail: "20 pages", icon: "bookmark", done: true, week: [true, true, true, false, true, true], streak: 23 },
  { id: "walk", title: "Walk outside", detail: "8,000 steps", icon: "compass", done: true, week: [true, true, true, true, true, true], streak: 41 },
  { id: "water", title: "Drink water", detail: "Six glasses", icon: "bolt", done: false, week: [true, false, true, true, true, false], streak: 0 },
  { id: "sleep", title: "Lights out", detail: "Before 11 pm", icon: "moon", done: false, week: [false, true, true, false, true, true], streak: 0 },
]

// The streak a habit would have if done today: the days in a row before today, plus one.
const run = (h: Habit) => {
  let n = 0
  for (let i = h.week.length - 1; i >= 0 && h.week[i]; i--) n++
  return n + 1
}

export default function HabitTrackerDemo() {
  const [tab, setTab] = React.useState("today")
  const [habits, setHabits] = React.useState(HABITS)
  const done = habits.filter((h) => h.done).length
  const history = [...HISTORY.slice(0, -1), done]

  const toggle = (id: string) => setHabits((list) => list.map((h) => (h.id !== id ? h : h.done ? { ...h, done: false, streak: 0 } : { ...h, done: true, streak: h.streak || run(h) })))

  return <HabitTracker habits={habits} history={history} most={4} streak={Math.max(...habits.map((h) => h.streak))} onToggle={toggle} tab={tab} onTabChange={setTab} />
}
