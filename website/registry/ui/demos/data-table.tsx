"use client"

import * as React from "react"

import { DataTable, type DataTableBulkAction, type DataTableColumn } from "../data-table"

type Status = "Confirmed" | "Reminder sent" | "Waiting list" | "Cancelled" | "No-show"

type Visit = {
  id: string
  patient: string
  reason: string
  clinician: string
  room: string
  /** Day of the week of 11 May 2026, 0 for Monday. */
  day: number
  time: string
  status: Status
  reminder: "Answered" | "No reply yet" | "Not sent" | "Not needed"
}

const clinicians = [
  ["Dr Okafor", "Room 2"],
  ["Dr Lindqvist", "Room 1"],
  ["Dr Haddad", "Room 3"],
]
const dayNames = ["Mon 11 May", "Tue 12 May", "Wed 13 May", "Thu 14 May", "Fri 15 May"]
const reminders: Record<Status, Visit["reminder"]> = {
  Confirmed: "Answered",
  "Reminder sent": "No reply yet",
  "Waiting list": "Not sent",
  Cancelled: "Not needed",
  "No-show": "No reply yet",
}

// The week's visits at Northgate Dental: patient, reason, clinician, day, time, status.
const book: [string, string, number, number, string, Status][] = [
  ["Amara Nwosu", "Check-up", 0, 0, "08:30", "Confirmed"],
  ["Luis Pereira", "Filling", 0, 0, "09:15", "Confirmed"],
  ["Neha Sato", "Hygienist", 1, 0, "09:30", "No-show"],
  ["Owen Brandt", "Crown fitting", 2, 0, "10:15", "Confirmed"],
  ["Dara Mbeki", "Check-up", 1, 0, "11:00", "Confirmed"],
  ["Priya Raman", "Whitening", 2, 0, "11:45", "Cancelled"],
  ["Tomas Keller", "First visit", 0, 0, "13:30", "Confirmed"],
  ["Ines Duarte", "Hygienist", 1, 0, "14:15", "Confirmed"],
  ["Hannah Weiss", "X-ray", 2, 0, "15:00", "Confirmed"],
  ["Kofi Asante", "Check-up", 0, 1, "08:30", "Confirmed"],
  ["Mei Tanaka", "Filling", 2, 1, "09:15", "Confirmed"],
  ["Jonas Lindholm", "Extraction", 0, 1, "10:15", "Cancelled"],
  ["Farah Aziz", "Hygienist", 1, 1, "11:00", "Confirmed"],
  ["Rosa Delgado", "Check-up", 1, 1, "11:45", "Confirmed"],
  ["Samuel Okoye", "Crown fitting", 2, 1, "13:30", "No-show"],
  ["Elena Petrova", "First visit", 0, 1, "14:15", "Confirmed"],
  ["Arjun Mehta", "Check-up", 0, 1, "15:00", "Confirmed"],
  ["Chloe Martin", "Whitening", 2, 2, "08:30", "Confirmed"],
  ["Yusuf Demir", "Filling", 0, 2, "09:15", "Confirmed"],
  ["Grace Adeyemi", "Hygienist", 1, 2, "09:30", "Confirmed"],
  ["Noah Fischer", "Check-up", 0, 2, "10:15", "Cancelled"],
  ["Lucia Romano", "X-ray", 2, 2, "11:00", "Confirmed"],
  ["Ibrahim Saleh", "Extraction", 0, 2, "13:30", "Confirmed"],
  ["Sofia Jansen", "Hygienist", 1, 2, "14:15", "Confirmed"],
  ["Daniel Kowalski", "Check-up", 1, 2, "15:00", "Confirmed"],
  ["Aisha Rahman", "First visit", 0, 3, "08:30", "Confirmed"],
  ["Mateo Vargas", "Filling", 0, 3, "09:30", "Confirmed"],
  ["Ella Thompson", "Check-up", 1, 3, "10:15", "Reminder sent"],
  ["Hiro Yamada", "Crown fitting", 2, 3, "11:00", "Confirmed"],
  ["Zara Hussain", "Hygienist", 1, 3, "11:45", "Reminder sent"],
  ["Felix Bauer", "Check-up", 0, 3, "13:30", "Waiting list"],
  ["Maya Goldberg", "Whitening", 2, 3, "14:15", "Reminder sent"],
  ["Oscar Nilsson", "X-ray", 2, 3, "15:00", "Confirmed"],
  ["Leila Karimi", "Check-up", 1, 4, "08:30", "Reminder sent"],
  ["Ben Carter", "Filling", 0, 4, "09:15", "Reminder sent"],
  ["Anika Shah", "Hygienist", 1, 4, "09:30", "Confirmed"],
  ["Victor Moreau", "Extraction", 0, 4, "10:15", "Waiting list"],
  ["Thandi Dlamini", "First visit", 0, 4, "11:00", "Reminder sent"],
  ["Paul Becker", "Crown fitting", 2, 4, "11:45", "Waiting list"],
  ["Nina Ivanova", "Check-up", 1, 4, "13:30", "Reminder sent"],
  ["Carlos Mendes", "Whitening", 2, 4, "14:15", "Waiting list"],
  ["Ruth Abebe", "Check-up", 0, 4, "15:00", "Reminder sent"],
]

const visits: Visit[] = book.map(([patient, reason, who, day, time, status], index) => ({
  id: `v${String(index + 1).padStart(2, "0")}`,
  patient,
  reason,
  clinician: clinicians[who][0],
  room: clinicians[who][1],
  day,
  time,
  status,
  reminder: reminders[status],
}))

const statusOrder: Status[] = ["Confirmed", "Reminder sent", "Waiting list", "Cancelled", "No-show"]

const glyph = (d: string) => (
  <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
const tick = "m2.5 6.5 2.5 2.5 4.5-5.5"
const plane = "M10.5 1.5 5 7m5.5-5.5L7 10.5 5 7 1.5 5z"
const cross = "m3 3 6 6m0-6-6 6"
const alert = "M6 2.75v4M6 9.1v.15"
const clock = "M6 3.5V6l1.75 1.25M10.5 6a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0z"
const dash = "M3.5 6h5"

// Each status has its own fill and its own mark, so none relies on colour.
const statusLook: Record<Status, [string, React.ReactNode]> = {
  Confirmed: ["bg-primary text-primary-foreground", glyph(tick)],
  "Reminder sent": ["border border-border bg-background text-foreground", glyph(plane)],
  "Waiting list": [
    "border border-input text-foreground",
    <span key="ring" aria-hidden="true" className="size-2 shrink-0 rounded-full border-[1.5px] border-current" />,
  ],
  Cancelled: ["border border-border bg-background text-foreground", glyph(cross)],
  "No-show": ["bg-foreground text-background", glyph(alert)],
}

function StatusBadge({ status }: { status: Status }) {
  const [look, mark] = statusLook[status]
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-xs leading-none font-medium whitespace-nowrap ${look}`}>
      {mark}
      {status}
    </span>
  )
}

const reminderMark: Record<Visit["reminder"], string> = {
  Answered: tick,
  "No reply yet": clock,
  "Not sent": dash,
  "Not needed": dash,
}

const columns: DataTableColumn<Visit>[] = [
  {
    id: "patient",
    header: "Patient",
    sortable: true,
    value: (visit) => visit.patient,
    className: "min-w-36",
    cell: (visit) => (
      <>
        <span className="block font-medium whitespace-nowrap">{visit.patient}</span>
        <span className="block text-xs text-muted-foreground">{visit.reason}</span>
      </>
    ),
  },
  {
    id: "clinician",
    header: "Clinician",
    sortable: true,
    value: (visit) => visit.clinician,
    cell: (visit) => <span className="whitespace-nowrap">{visit.clinician}</span>,
  },
  {
    id: "room",
    header: "Room",
    sortable: true,
    value: (visit) => visit.room,
    cell: (visit) => <span className="whitespace-nowrap text-muted-foreground">{visit.room}</span>,
  },
  {
    id: "time",
    header: "Time",
    sortable: true,
    searchable: false,
    value: (visit) => `2026-05-${11 + visit.day}T${visit.time}`,
    cell: (visit) => (
      <time dateTime={`2026-05-${11 + visit.day}T${visit.time}`} className="whitespace-nowrap tabular-nums">
        <span className="text-muted-foreground">{dayNames[visit.day]}</span>{" "}
        <span className="font-medium">{visit.time}</span>
      </time>
    ),
  },
  {
    id: "status",
    header: "Status",
    sortable: true,
    value: (visit) => statusOrder.indexOf(visit.status),
    cell: (visit) => <StatusBadge status={visit.status} />,
  },
  {
    id: "reminder",
    header: "Reminder",
    value: (visit) => visit.reminder,
    cell: (visit) => (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-muted-foreground">
        {glyph(reminderMark[visit.reminder])}
        {visit.reminder}
      </span>
    ),
  },
]

export default function DataTableDemo() {
  const [rows, setRows] = React.useState(visits)
  const change = (chosen: Visit[], patch: Partial<Visit>) => {
    const ids = new Set(chosen.map((visit) => visit.id))
    setRows((before) => before.map((visit) => (ids.has(visit.id) ? { ...visit, ...patch } : visit)))
  }
  const bulkActions: DataTableBulkAction<Visit>[] = [
    {
      id: "remind",
      label: "Send reminder",
      icon: glyph(plane),
      primary: true,
      onSelect: (chosen) => change(chosen, { status: "Reminder sent", reminder: "No reply yet" }),
    },
    {
      id: "confirm",
      label: "Mark confirmed",
      icon: glyph(tick),
      onSelect: (chosen) => change(chosen, { status: "Confirmed", reminder: "Answered" }),
    },
    {
      id: "cancel",
      label: "Cancel",
      icon: glyph(cross),
      onSelect: (chosen) => change(chosen, { status: "Cancelled", reminder: "Not needed" }),
    },
  ]
  return (
    <DataTable
      title="Visits"
      description="Northgate Dental, 11 to 15 May"
      noun={["visit", "visits"]}
      columns={columns}
      rows={rows}
      getRowId={(visit) => visit.id}
      getRowLabel={(visit) => `${visit.patient}, ${dayNames[visit.day]} at ${visit.time}`}
      searchPlaceholder="Patient, clinician or room"
      filter={{
        label: "Status",
        allLabel: "All statuses",
        options: statusOrder.map((status) => ({ value: status, label: status })),
        value: (visit) => visit.status,
      }}
      bulkActions={bulkActions}
      defaultSort={{ id: "time", direction: "ascending" }}
      defaultSelected={["v03", "v06"]}
      actions={
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1.5 rounded-button bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M8 3v10M3 8h10" />
          </svg>
          New visit
        </button>
      }
    />
  )
}
