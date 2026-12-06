import * as React from "react"

import { CalendarDay, type CalendarEvent } from "../calendar-day"

const START: CalendarEvent[] = [
  { id: "1", dayId: "wed", title: "Team stand-up", place: "Elm room", start: 9, end: 9.5, tone: "soft" },
  { id: "2", dayId: "wed", title: "Design review", place: "Studio, second floor", start: 10, end: 11.5, tone: "primary", people: ["AO", "TK", "MR", "JL"] },
  { id: "3", dayId: "wed", title: "Lunch with Amara", place: "Corner Table", start: 12.5, end: 13.5, tone: "soft", people: ["AO"] },
  { id: "4", dayId: "wed", title: "Planning workshop", place: "Elm room", start: 14, end: 16, tone: "strong", people: ["TK", "MR"] },
  { id: "5", dayId: "mon", title: "Week kick-off", place: "Elm room", start: 9, end: 10, tone: "primary", people: ["TK", "MR", "AO"] },
  { id: "6", dayId: "mon", title: "Budget check with Rafael", place: "Call", start: 15, end: 15.75, tone: "soft" },
  { id: "7", dayId: "tue", title: "Dentist", place: "Larch Street Clinic", start: 8.5, end: 9.5, tone: "soft" },
  { id: "8", dayId: "tue", title: "Writing time", start: 10, end: 12, tone: "strong" },
  { id: "9", dayId: "tue", title: "Interview: Mei Tanaka", place: "Studio, second floor", start: 14, end: 15, tone: "primary", people: ["MT", "JL"] },
  { id: "10", dayId: "fri", title: "Demo day", place: "Main hall", start: 11, end: 13, tone: "primary", people: ["AO", "TK", "MR", "JL", "SP"] },
  { id: "11", dayId: "fri", title: "Team lunch", place: "Corner Table", start: 13, end: 14, tone: "soft" },
  { id: "12", dayId: "sat", title: "Flight to Lisbon", place: "Gate B14", start: 8.25, end: 11, tone: "strong" },
]

export default function CalendarDayDemo() {
  const [day, setDay] = React.useState("wed")
  const [events, setEvents] = React.useState(START)

  // Puts a one hour event in the first free hour of the day on show.
  const add = (dayId: string) => {
    const taken = events.filter((e) => e.dayId === dayId)
    for (let hour = 9; hour <= 16; hour++) {
      if (taken.every((e) => e.end <= hour || e.start >= hour + 1)) {
        setEvents([...events, { id: `new-${events.length}`, dayId, title: "New event", place: "No place yet", start: hour, end: hour + 1, tone: "soft" }])
        return
      }
    }
  }

  return <CalendarDay day={day} onDayChange={setDay} events={events} onAddEvent={add} />
}
