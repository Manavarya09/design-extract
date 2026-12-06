import * as React from "react"

import { SleepReport, type SleepNight, type SleepStage } from "../sleep-report"

const WEEK: SleepNight[] = [
  { id: "mon", short: "M", name: "Monday", bed: 23.25, wake: 30.5 },
  { id: "tue", short: "T", name: "Tuesday", bed: 23.75, wake: 30.75 },
  { id: "wed", short: "W", name: "Wednesday", bed: 24.5, wake: 30.5 },
  { id: "thu", short: "T", name: "Thursday", bed: 23, wake: 30.25 },
  { id: "fri", short: "F", name: "Friday", bed: 24.75, wake: 32 },
  { id: "sat", short: "S", name: "Saturday", bed: 24.25, wake: 31.5 },
  { id: "sun", short: "S", name: "Sunday", bed: 23, wake: 31 },
]

const SHAPE: SleepStage[] = [0, 0, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 2, 2, 3, 3, 3, 2, 2, 2, 1, 1, 1, 2, 0, 2, 2, 3, 3, 2, 2, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 2, 2, 0, 2, 1, 1]
const BEFORE = ["Sunday into Monday", "Monday into Tuesday", "Tuesday into Wednesday", "Wednesday into Thursday", "Thursday into Friday", "Friday into Saturday", "Saturday into Sunday"]

// Each night: the same shape of sleep, stretched to its length, with the score following the hours.
function nightOf(n: SleepNight) {
  const steps = Math.round((n.wake - n.bed) * 6)
  const stages = Array.from({ length: steps }, (_, i) => SHAPE[Math.floor((i / steps) * SHAPE.length)])
  const score = Math.min(96, Math.round(52 + (n.wake - n.bed) * 4.4))
  return { stages, score, verdict: score >= 80 ? "Good" : score >= 70 ? "Fair" : "Short" }
}

export default function SleepReportDemo() {
  const [night, setNight] = React.useState("sun")
  const index = WEEK.findIndex((n) => n.id === night)
  const n = WEEK[index]
  const { stages, score, verdict } = nightOf(n)
  return <SleepReport title={night === "sun" ? "Last night" : n.name} date={BEFORE[index]} stages={stages} start={n.bed} score={score} verdict={verdict} week={WEEK} night={night} onNightChange={setNight} />
}
