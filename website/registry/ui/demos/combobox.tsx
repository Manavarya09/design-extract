"use client"

import * as React from "react"

import {
  Combobox,
  ComboboxList,
  ComboboxOption,
  type ComboboxItem,
} from "../combobox"

function Initials({ children }: { children: string }) {
  return (
    <span className="grid size-8 place-items-center rounded-full border border-current/40 text-[0.6875rem] font-medium">
      {children}
    </span>
  )
}

type Patient = ComboboxItem & { phone: string; next: string; clinician: string }

const patients: Patient[] = [
  { value: "lindqvist", label: "Amara Lindqvist", description: "Born 14 Mar 1988 · last seen 2 May", phone: "07700 900 142", next: "Tue 12 May, 09:30", clinician: "Dr Okafor" },
  { value: "sesay", label: "Amadou Sesay", description: "Born 3 Nov 1971 · last seen 20 Apr", phone: "07700 900 377", next: "Nothing booked", clinician: "Dr Reyes" },
  { value: "adeyemi", label: "Tamara Adeyemi", description: "Born 27 Jul 2001 · new patient", phone: "07700 900 518", next: "Thu 14 May, 14:00", clinician: "Sam Bello" },
  { value: "castell", label: "Jonah Castell", description: "Born 9 Jan 1994 · last seen 6 May", phone: "07700 900 263", next: "Mon 18 May, 11:15", clinician: "Dr Okafor" },
  { value: "moreau", label: "Elise Moreau", description: "Born 30 Sep 1965 · last seen 12 Feb", phone: "07700 900 904", next: "On the waiting list", clinician: "Dr Reyes" },
  { value: "nakata", label: "Kenji Nakata", description: "Born 18 Jun 1983 · last seen 28 Apr", phone: "07700 900 651", next: "Fri 15 May, 08:45", clinician: "Priya Wren" },
  { value: "obrien", label: "Maeve O'Brien", description: "Born 5 Dec 2012 · with a guardian", phone: "07700 900 730", next: "Wed 27 May, 16:00", clinician: "Sam Bello" },
].map((p) => ({
  ...p,
  leading: <Initials>{p.label.split(" ").map((w) => w[0]).join("")}</Initials>,
}))

const Search = (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </svg>
)

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// A drawn copy of the input, for the pictures of the open list.
function InputPicture({ text }: { text: string }) {
  return (
    <div className="flex h-10 items-center gap-2 rounded-button border border-foreground bg-background px-3 text-sm">
      <span className="flex shrink-0 text-muted-foreground [&_svg]:size-4">{Search}</span>
      <span className="flex-1 truncate">
        {text}
        <span className="ml-px inline-block h-4 w-px translate-y-0.5 bg-foreground" />
      </span>
    </div>
  )
}

export default function ComboboxDemo() {
  const [value, setValue] = React.useState<string | null>("lindqvist")
  const patient = patients.find((p) => p.value === value)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10">
      <div className="rounded-card border border-border bg-card text-card-foreground">
        <div className="px-5 py-6 sm:px-7">
          <label htmlFor="demo-patient" className="text-lg font-pack-heading">
            Find a patient
          </label>
          <p id="demo-patient-hint" className="mt-1 mb-4 text-sm text-muted-foreground">
            Search by name, date of birth or phone number.
          </p>
          <Combobox
            id="demo-patient"
            aria-describedby="demo-patient-hint"
            items={patients}
            value={value}
            onValueChange={setValue}
            leading={Search}
            placeholder="Start typing a name"
            filter={(item, q) =>
              `${item.label} ${item.description} ${(item as Patient).phone}`.toLowerCase().includes(q.toLowerCase())
            }
            empty={(q) => (
              <>
                No patient matches <span className="font-medium text-foreground">{q}</span>. Check the
                spelling, or add them as a new patient.
              </>
            )}
          />
        </div>

        <div className="border-t border-border px-5 py-5 sm:px-7">
          {patient ? (
            <>
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-sm font-medium text-background">
                  {patient.label.split(" ").map((w) => w[0]).join("")}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-pack-heading">{patient.label}</p>
                  <p className="truncate text-sm text-muted-foreground">{patient.description}</p>
                </div>
              </div>
              <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground">Next visit</dt>
                  <dd className="mt-0.5 font-medium tabular-nums">{patient.next}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Usually sees</dt>
                  <dd className="mt-0.5 font-medium">{patient.clinician}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Mobile</dt>
                  <dd className="mt-0.5 font-medium tabular-nums">{patient.phone}</dd>
                </div>
              </dl>
              <div className="mt-6 flex flex-wrap gap-2">
                <button type="button" className={`inline-flex h-9 items-center rounded-button bg-primary px-3.5 text-sm font-medium text-primary-foreground ${focus}`}>
                  Book a visit
                </button>
                <button type="button" className={`inline-flex h-9 items-center rounded-button border border-input bg-background px-3.5 text-sm font-medium text-foreground ${focus}`}>
                  Open record
                </button>
              </div>
            </>
          ) : (
            <p className="py-6 text-sm text-muted-foreground">
              No patient chosen. Pick one above to see their next visit and contact details.
            </p>
          )}
        </div>
      </div>

      {/* The open list, drawn as pictures so it shows without typing. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
        <div role="img" aria-label="The list while typing ama: three matching patients with the second one highlighted.">
          <InputPicture text="ama" />
          <ComboboxList className="mt-1.5">
            <ComboboxOption item={patients[0]} query="ama" selected />
            <ComboboxOption item={patients[1]} query="ama" active />
            <ComboboxOption item={patients[2]} query="ama" />
          </ComboboxList>
        </div>

        <div role="img" aria-label="The list when nothing matches: a short message.">
          <InputPicture text="zelda" />
          <ComboboxList
            className="mt-1.5"
            empty={
              <>
                No patient matches <span className="font-medium text-foreground">zelda</span>. Check the
                spelling, or add them as a new patient.
              </>
            }
          />
        </div>
      </div>
    </div>
  )
}
