import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { TripItinerary, type TripDay } from "../trip-itinerary"

const DAYS: TripDay[] = [
  {
    id: "d1",
    label: "Day 1",
    short: "Thu 17",
    date: "Thursday 17 December",
    theme: "Arrival and Alfama",
    distance: "5.8 km, mostly on foot",
    items: [
      { id: "f", time: "09:40", icon: "send", title: "Flight TP 1337 to Lisbon", place: "Lisbon Airport, Terminal 1", detail: "Lands 11:15, seat 14A", status: "Ref TP4K9Q", confirmed: true, at: [0.88, 0.14] },
      { id: "h", time: "13:00", icon: "home", title: "Check in at Casa Azulejo", place: "Rua das Flores 42, Chiado", detail: "3 nights, breakfast included", status: "Confirmed", confirmed: true, at: [0.3, 0.5] },
      { id: "l", time: "14:30", icon: "flame", title: "Lunch at Tasca do Rio", place: "Largo do Chafariz, Alfama", detail: "Table for two, by the window", status: "Confirmed", confirmed: true, at: [0.6, 0.64] },
      { id: "m", time: "16:30", icon: "image", title: "National Tile Museum", place: "Rua da Madre de Deus 4", detail: "Open until 18:00", status: "Tickets at the door", at: [0.84, 0.42] },
      { id: "d", time: "20:30", icon: "star", title: "Dinner at Mira Douro", place: "Rua de Sao Tome 8, Alfama", detail: "Fado from 21:30", status: "Ref MD-2210", confirmed: true, at: [0.56, 0.3] },
    ],
  },
  {
    id: "d2",
    label: "Day 2",
    short: "Fri 18",
    date: "Friday 18 December",
    theme: "Sintra by train",
    distance: "9.1 km, train and on foot",
    items: [
      { id: "t", time: "08:41", icon: "truck", title: "Train to Sintra", place: "Rossio Station, platform 3", detail: "40 minutes, every 20 minutes", status: "Return tickets", confirmed: true, at: [0.18, 0.7] },
      { id: "p", time: "10:00", icon: "compass", title: "Pena Palace and park", place: "Estrada da Pena, Sintra", detail: "Timed entry 10:00", status: "Ref PENA-88413", confirmed: true, at: [0.5, 0.2] },
      { id: "q", time: "13:30", icon: "flame", title: "Lunch at Casa Piriquita", place: "Rua das Padarias 1, Sintra", detail: "Try the travesseiros", status: "Walk in", at: [0.42, 0.52] },
      { id: "r", time: "15:00", icon: "image", title: "Quinta da Regaleira", place: "Rua Barbosa du Bocage 5", detail: "The initiation well", status: "Pay on arrival", at: [0.74, 0.6] },
    ],
  },
  {
    id: "d3",
    label: "Day 3",
    short: "Sat 19",
    date: "Saturday 19 December",
    theme: "Belem and the river",
    distance: "7.2 km, tram and on foot",
    items: [
      { id: "b", time: "09:30", icon: "image", title: "Jeronimos Monastery", place: "Praca do Imperio, Belem", detail: "Cloister opens 09:30", status: "Ref JM-55102", confirmed: true, at: [0.16, 0.42] },
      { id: "c", time: "11:30", icon: "heart", title: "Pasteis at the old bakery", place: "Rua de Belem 84", detail: "The queue moves fast", status: "Walk in", at: [0.36, 0.56] },
      { id: "e", time: "13:00", icon: "compass", title: "Walk along the river", place: "From Belem Tower to Cais do Sodre", at: [0.7, 0.72] },
      { id: "g", time: "19:30", icon: "star", title: "Dinner at Prado", place: "Travessa das Pedras Negras 2", detail: "Tasting menu", status: "Ref PR-7781", confirmed: true, at: [0.86, 0.3] },
    ],
  },
  {
    id: "d4",
    label: "Day 4",
    short: "Sun 20",
    date: "Sunday 20 December",
    theme: "Home",
    items: [
      { id: "o", time: "11:00", icon: "logout", title: "Check out", place: "Casa Azulejo, Chiado", status: "Bags held until 15:00", confirmed: true },
      { id: "k", time: "16:05", icon: "send", title: "Flight TP 1336 home", place: "Lisbon Airport, Terminal 1", detail: "Boarding 15:25, seat 14A", status: "Ref TP4K9Q", confirmed: true },
    ],
  },
]

export default function TripItineraryDemo() {
  const [day, setDay] = React.useState("d1")
  return (
    <TripItinerary
      name="Lisbon long weekend"
      kicker="Portugal, 4 days"
      dates="Thu 17 to Sun 20 December"
      travellers={["NK", "JR"]}
      image={photo("sunset-street")}
      imageLabel={photoAlt("sunset-street")}
      days={DAYS}
      day={day}
      onDayChange={setDay}
    />
  )
}
