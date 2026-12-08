import * as React from "react"

import { WeekCalendar, type WeekDay, type WeekEvent } from "../week-calendar"

const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"]
const IDS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"]

// A week from its first Monday, running into the next month when it has to.
const weekOf = (first: number, monthDays: number, month: string, next: string): WeekDay[] =>
  IDS.map((id, i) => {
    const over = first + i > monthDays
    const date = over ? first + i - monthDays : first + i
    return { id: `${first}-${id}`, letter: LETTERS[i], date, label: `${NAMES[i]} ${date} ${over ? next : month}` }
  })

const WEEKS = [weekOf(30, 30, "November", "December"), weekOf(7, 31, "December", "January"), weekOf(14, 31, "December", "January"), weekOf(21, 31, "December", "January")]

const ev = (week: number, day: string, list: Omit<WeekEvent, "dayId">[]) => list.map((e) => ({ ...e, id: `${week}-${day}-${e.id}`, dayId: `${week}-${day}` }))

const START: WeekEvent[] = [
  ...ev(7, "mon", [
    { id: "a", title: "Week planning", place: "Room 4B", start: 9, end: 10, tone: "primary" },
    { id: "b", title: "Design critique", place: "Studio", start: 11, end: 12.5, tone: "card" },
    { id: "c", title: "Gym", place: "Northside Fitness", start: 18, end: 19, tone: "secondary" },
  ]),
  ...ev(7, "tue", [
    { id: "1", title: "Morning swim", place: "Castle Baths", start: 7.5, end: 8.5, tone: "card" },
    { id: "2", title: "Roadmap review", place: "Room 4B", start: 9, end: 10.5, tone: "primary" },
    { id: "3", title: "Call with Okafor and Lin", place: "Video", start: 10, end: 11, tone: "secondary" },
    { id: "4", title: "Lunch with Priya", place: "Fig and Olive", start: 12.5, end: 13.5, tone: "accent" },
    { id: "5", title: "Deep work", start: 14, end: 16.5, tone: "strong" },
    { id: "6", title: "Hiring sync", place: "Room 2A", start: 15, end: 15.75, tone: "card" },
    { id: "7", title: "Pick up Theo", place: "Hillside School", start: 17.25, end: 17.75, tone: "secondary" },
  ]),
  ...ev(7, "wed", [
    { id: "a", title: "Dentist", place: "Larch Street Clinic", start: 8, end: 9, tone: "card" },
    { id: "b", title: "Quarterly numbers", place: "Board room", start: 10, end: 12, tone: "strong" },
    { id: "c", title: "One to one, Mateo", place: "Cafe corner", start: 14, end: 14.5, tone: "accent" },
  ]),
  ...ev(7, "thu", [
    { id: "a", title: "Workshop: onboarding", place: "Room 4B", start: 9.5, end: 12.5, tone: "primary" },
    { id: "b", title: "Vendor call", place: "Video", start: 11, end: 11.5, tone: "card" },
    { id: "c", title: "Team dinner", place: "Lantern House", start: 18, end: 19, tone: "accent" },
  ]),
  ...ev(7, "fri", [
    { id: "a", title: "Demo day", place: "Main hall", start: 13, end: 15, tone: "primary" },
    { id: "b", title: "Drinks", place: "The Grove", start: 17, end: 19, tone: "secondary" },
  ]),
  ...ev(7, "sat", [{ id: "a", title: "Farmers market", place: "Station Square", start: 9, end: 10.5, tone: "accent" }]),
  ...ev(14, "mon", [{ id: "a", title: "Week planning", place: "Room 4B", start: 9, end: 10, tone: "primary" }]),
  ...ev(14, "wed", [{ id: "a", title: "Flight to Oslo", place: "Gate C7", start: 8, end: 10.5, tone: "strong" }]),
]

export default function WeekCalendarDemo() {
  const [week, setWeek] = React.useState(1)
  const [day, setDay] = React.useState("7-tue")
  const [events, setEvents] = React.useState(START)
  const days = WEEKS[week]
  const first = days[0].id.split("-")[0]

  const moveWeek = (to: number) => {
    const w = Math.max(0, Math.min(WEEKS.length - 1, to))
    const index = days.findIndex((d) => d.id === day)
    setWeek(w)
    setDay(WEEKS[w][Math.max(0, index)].id)
  }

  // Puts a one hour event in the first free hour of the open day.
  const add = (dayId: string) => {
    const taken = events.filter((e) => e.dayId === dayId)
    for (let hour = 9; hour <= 17; hour++) {
      if (taken.every((e) => e.end <= hour || e.start >= hour + 1)) {
        setEvents([...events, { id: `new-${events.length}`, dayId, title: "New event", start: hour, end: hour + 1, tone: "card" }])
        return
      }
    }
  }

  return (
    <WeekCalendar
      month={(days.find((d) => d.id === day) ?? days[0]).label.split(" ")[2]}
      year="2026"
      week={`Week ${49 + week}`}
      days={days}
      events={events}
      day={day}
      onDayChange={setDay}
      onPrevWeek={() => moveWeek(week - 1)}
      onNextWeek={() => moveWeek(week + 1)}
      onToday={() => {
        setWeek(1)
        setDay("7-tue")
      }}
      todayId="7-tue"
      nowHour={first === "7" ? 11.4 : undefined}
      onAdd={add}
    />
  )
}
