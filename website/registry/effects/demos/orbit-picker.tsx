import * as React from "react"

import { OrbitPicker, type OrbitItem, type OrbitPickerProps } from "../orbit-picker"

function Glyph({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const ITEMS: OrbitItem[] = [
  { label: "Online booking", group: "Diary", detail: "Patients pick a time from the gaps you open, without a phone call.", icon: <Glyph d="M5 6h14v13H5z M5 10h14 M9 4v4 M15 4v4" /> },
  { label: "Text reminders", group: "Messages", detail: "A text goes out the day before. One tap confirms the visit.", icon: <Glyph d="M4 6h16v10H10l-4 4v-4H4z" /> },
  { label: "Waiting list", group: "Diary", detail: "A slot handed back is offered to the next person on the list.", icon: <Glyph d="M9 7h10 M9 12h10 M9 17h10 M5 7h.01 M5 12h.01 M5 17h.01" /> },
  { label: "Payments", group: "Admin", detail: "Deposits are taken when the visit is booked and refunded on time.", icon: <Glyph d="M3 7h18v11H3z M3 11h18 M7 15h3" /> },
  { label: "Monthly report", group: "Admin", detail: "Missed visits, busy hours and empty chair time for each room.", icon: <Glyph d="M5 19V5 M5 19h14 M9 16v-5 M13 16V8 M17 16v-3" /> },
  { label: "Email", group: "Messages", detail: "Confirmations and receipts go out by email as soon as a visit is booked.", icon: <Glyph d="M4 6h16v12H4z M4 7l8 6 8-6" /> },
  { label: "Rooms", group: "Diary", detail: "Each room keeps its own diary, so nothing is booked twice.", icon: <Glyph d="M7 21V4h10v17 M4 21h16 M14 12h.01" /> },
  { label: "Staff rota", group: "Admin", detail: "Shifts and time off sit beside the diary they affect.", icon: <Glyph d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M5 20a7 7 0 0 1 14 0" /> },
  { label: "Intake forms", group: "Messages", detail: "Patients fill in their details at home, before the visit.", icon: <Glyph d="M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h3" /> },
  { label: "Video visits", group: "Diary", detail: "A visit can be held by video when travel is hard.", icon: <Glyph d="M4 7h11v10H4z M15 11l5-3v8l-5-3" /> },
  { label: "Alerts", group: "Messages", detail: "The front desk hears a chime when someone cancels late.", icon: <Glyph d="M7 16V11a5 5 0 0 1 10 0v5l2 2H5z M10 20h4" /> },
  { label: "Opening hours", group: "Admin", detail: "Set the hours once and the gaps on offer follow them.", icon: <Glyph d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2" /> },
  { label: "Locations", group: "Diary", detail: "Several clinics share one patient list and one login.", icon: <Glyph d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" /> },
  { label: "Phone", group: "Messages", detail: "Patients without a mobile get a recorded call instead.", icon: <Glyph d="M8 3h8v18H8z M11 18h2" /> },
  { label: "Access", group: "Admin", detail: "Each person sees only the records their job needs.", icon: <Glyph d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4" /> },
]

export default function Demo(props: OrbitPickerProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <OrbitPicker {...rest} items={ITEMS} center="Harbor" label="What Harbor does" filters={false} className="w-[600px]" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-4 py-14">
      <div className="grid w-full max-w-xl min-w-0 justify-items-center text-center">
        <p className="text-sm text-muted-foreground">Everything round one diary</p>
        <h2 className="mt-2 text-title font-pack-display tracking-display text-balance">What Harbor does</h2>
        <p className="mt-3 mb-4 max-w-[44ch] text-sm text-muted-foreground">Pick a circle to read about it, or use a chip to show one group.</p>
        <OrbitPicker {...rest} items={ITEMS} center="Harbor" label="What Harbor does" />
      </div>
    </div>
  )
}
