"use client"

import * as React from "react"

import { ChartCard, type ChartPeriod } from "../chart-card"

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

const bookings: ChartPeriod[] = [
  {
    id: "this",
    label: "This week",
    categories: days,
    series: [
      { name: "Booked online", data: [31, 38, 35, 42, 47, 16, 5] },
      { name: "By phone", data: [14, 12, 15, 11, 12, 4, 2] },
    ],
    summary: { value: "284", label: "visits, 11 to 17 May" },
  },
  {
    id: "last",
    label: "Last week",
    categories: days,
    series: [
      { name: "Booked online", data: [27, 32, 35, 34, 40, 13, 3] },
      { name: "By phone", data: [13, 14, 12, 13, 11, 5, 2] },
    ],
    summary: { value: "254", label: "visits, 4 to 10 May" },
  },
]

const noShows: ChartPeriod[] = [
  {
    id: "8",
    label: "8 weeks",
    categories: ["23 Mar", "30 Mar", "6 Apr", "13 Apr", "20 Apr", "27 Apr", "4 May", "11 May"],
    series: [
      { name: "No-shows", data: [16, 14, 15, 12, 13, 12, 12, 9] },
      { name: "Late cancellations", data: [9, 11, 8, 10, 7, 8, 6, 7] },
    ],
    summary: { value: "9", label: "no-shows this week" },
  },
  {
    id: "12",
    label: "12 weeks",
    categories: ["23 Feb", "2 Mar", "9 Mar", "16 Mar", "23 Mar", "30 Mar", "6 Apr", "13 Apr", "20 Apr", "27 Apr", "4 May", "11 May"],
    series: [
      { name: "No-shows", data: [21, 19, 20, 17, 16, 14, 15, 12, 13, 12, 12, 9] },
      { name: "Late cancellations", data: [12, 10, 13, 11, 9, 11, 8, 10, 7, 8, 6, 7] },
    ],
    summary: { value: "9", label: "no-shows this week" },
  },
]

export default function ChartCardDemo() {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <ChartCard
        title="Bookings by day"
        description="Northgate Dental, all clinicians"
        type="bar"
        periods={bookings}
        highlightIndex={3}
      />
      <ChartCard
        title="No-shows by week"
        description="Since text reminders were switched on"
        type="line"
        periods={noShows}
      />
    </div>
  )
}
