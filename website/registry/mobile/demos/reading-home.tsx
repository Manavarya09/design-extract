import * as React from "react"

import { ReadingHome, type Book } from "../reading-home"

const BOOKS: Book[] = [
  { id: "tide", title: "The Tide Clock", author: "Odile Marsh", tone: "primary", motif: 0 },
  { id: "salt", title: "Salt Roads", author: "Ines Calloway", tone: "strong", motif: 1 },
  { id: "glass", title: "Glasshouse", author: "Tomas Reyes", tone: "plain", motif: 2 },
  { id: "north", title: "North of Quiet", author: "Wren Abbott", tone: "primary", motif: 3 },
  { id: "field", title: "Field Notes", author: "Mira Castellan", tone: "strong", motif: 0 },
]

export default function ReadingHomeDemo() {
  const [tab, setTab] = React.useState("home")
  const [current, setCurrent] = React.useState("tide")
  const [progress, setProgress] = React.useState(0.62)
  const [week, setWeek] = React.useState([32, 45, 0, 28, 51, 64, 22])

  // Continue reads ten more minutes; picking a book from the shelf starts it.
  const read = () => {
    setProgress((p) => Math.min(1, p + 0.06))
    setWeek((w) => [...w.slice(0, -1), w[w.length - 1] + 10])
  }
  const open = (id: string) => {
    setCurrent(id)
    setProgress(0.02)
  }

  return (
    <ReadingHome
      current={BOOKS.find((b) => b.id === current)}
      progress={progress}
      place={progress >= 1 ? "Finished" : `Chapter ${Math.max(1, Math.ceil(progress * 14))} of 14`}
      minutesLeft={Math.round((1 - progress) * 250)}
      onContinue={read}
      week={week}
      shelf={BOOKS.filter((b) => b.id !== current)}
      onOpenBook={open}
      tab={tab}
      onTabChange={setTab}
    />
  )
}
