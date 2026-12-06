"use client"

import * as React from "react"

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPanel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../dropdown-menu"

const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">
    <path d={d} />
  </svg>
)
const icons = {
  open: "M6.5 3.5H3.5v9h9v-3M9 3h4v4M13 3L7.5 8.5",
  clock: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5v3l2 1.5",
  bell: "M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3",
  door: "M4 13.5v-11h6v11M2.5 13.5h11M10 4.5l2 .5v8.5M8 8v.5",
  trash: "M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.5 9h6l.5-9M7 7v4M9 7v4",
  sliders: "M2.5 5h5M10.5 5h3M2.5 11h2M7.5 11h6M9 3.5v3M6 9.5v3",
  team: "M6 7.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5zM2 13c.4-2.2 1.9-3.3 4-3.3s3.6 1.1 4 3.3M10.5 3.2a2.2 2.2 0 0 1 0 4.2M11.8 9.9c1.2.4 1.9 1.5 2.2 3.1",
  card: "M2 4.5h12v7.5H2zM2 7h12M4.5 9.5h2.5",
  keys: "M1.5 4.5h13v7.5h-13zM4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 9.5h6",
  out: "M9.5 3H12.5v10H9.5M2.5 8h7M7 5.5L9.5 8 7 10.5",
}

const patients = [
  { time: "09:40", name: "Priya Raman", kind: "Check-up", room: "Room 2", clinician: "Dr Okafor" },
  { time: "10:30", name: "Amara Nwosu", kind: "Check-up and clean", room: "Room 2", clinician: "Dr Okafor" },
  { time: "11:30", name: "Joel Mbeki", kind: "Crown fitting", room: "Room 3", clinician: "Dr Haddad" },
  { time: "14:00", name: "Ines Carvalho", kind: "New patient exam", room: "Room 1", clinician: "Dr Okafor" },
]

type RowState = {
  name: string
  room: string
  onRoom?: (room: string) => void
  text: boolean
  onText?: (on: boolean) => void
  email: boolean
  onEmail?: (on: boolean) => void
  /** Only for the still picture: which row to draw as active. */
  active?: "room"
}

function RowItems({ name, room, onRoom, text, onText, email, onEmail, active }: RowState) {
  return (
    <>
      <DropdownMenuLabel>{name}</DropdownMenuLabel>
      <DropdownMenuItem icon={<Icon d={icons.open} />} shortcut="Enter">Open visit</DropdownMenuItem>
      <DropdownMenuItem icon={<Icon d={icons.clock} />} shortcut="R">Reschedule</DropdownMenuItem>
      <DropdownMenuItem icon={<Icon d={icons.bell} />} shortcut="⇧R">Send reminder now</DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger icon={<Icon d={icons.door} />} highlighted={active === "room"}>
          Move to room
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          <RoomItems room={room} onRoom={onRoom} />
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Reminders</DropdownMenuLabel>
      <DropdownMenuCheckboxItem checked={text} onCheckedChange={onText} onSelect={(event) => event.preventDefault()}>
        By text
      </DropdownMenuCheckboxItem>
      <DropdownMenuCheckboxItem checked={email} onCheckedChange={onEmail} onSelect={(event) => event.preventDefault()}>
        By email
      </DropdownMenuCheckboxItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem danger icon={<Icon d={icons.trash} />} shortcut="Del">Cancel visit</DropdownMenuItem>
    </>
  )
}

function RoomItems({ room, onRoom }: Pick<RowState, "room" | "onRoom">) {
  return (
    <DropdownMenuRadioGroup value={room} onValueChange={onRoom}>
      <DropdownMenuRadioItem value="Room 1">Room 1</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="Room 2">Room 2</DropdownMenuRadioItem>
      <DropdownMenuRadioItem value="Room 3" shortcut="Free">Room 3</DropdownMenuRadioItem>
    </DropdownMenuRadioGroup>
  )
}

function AccountItems({ view, onView }: { view: string; onView?: (view: string) => void }) {
  return (
    <>
      <div className="flex items-center gap-3 px-2.5 pb-2 pt-1.5">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background">
          CO
        </span>
        <div className="grid min-w-0">
          <span className="truncate text-sm font-medium">Dr Chidi Okafor</span>
          <span className="truncate text-xs text-muted-foreground">Northgate Dental, owner</span>
        </div>
      </div>
      <DropdownMenuSeparator />
      <DropdownMenuItem icon={<Icon d={icons.sliders} />} shortcut="⌘,">Clinic settings</DropdownMenuItem>
      <DropdownMenuItem icon={<Icon d={icons.team} />}>Team and roles</DropdownMenuItem>
      <DropdownMenuItem icon={<Icon d={icons.card} />}>Billing</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>Calendar opens on</DropdownMenuLabel>
      <DropdownMenuRadioGroup value={view} onValueChange={onView}>
        <DropdownMenuRadioItem value="day" shortcut="D" onSelect={(event) => event.preventDefault()}>Day</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="week" shortcut="W" onSelect={(event) => event.preventDefault()}>Week</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="rooms" shortcut="M" onSelect={(event) => event.preventDefault()}>By room</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem icon={<Icon d={icons.keys} />} shortcut="?">Keyboard shortcuts</DropdownMenuItem>
      <DropdownMenuItem icon={<Icon d={icons.out} />} shortcut="⇧⌘Q">Sign out</DropdownMenuItem>
    </>
  )
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function RowActions({ patient }: { patient: (typeof patients)[number] }) {
  const [room, setRoom] = React.useState(patient.room)
  const [text, setText] = React.useState(true)
  const [email, setEmail] = React.useState(false)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${patient.name}`}
        className={"grid size-8 shrink-0 place-items-center rounded-button border border-input bg-background text-foreground hover:bg-card data-[state=open]:bg-foreground data-[state=open]:text-background " + focus}
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
          <circle cx="3.5" cy="8" r="1.25" />
          <circle cx="8" cy="8" r="1.25" />
          <circle cx="12.5" cy="8" r="1.25" />
        </svg>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <RowItems name={patient.name} room={room} onRoom={setRoom} text={text} onText={setText} email={email} onEmail={setEmail} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Caption({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <p className="max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
      <span className="block font-medium text-foreground">{title}</span>
      {children}
    </p>
  )
}

export default function DropdownMenuDemo() {
  const [view, setView] = React.useState("day")
  return (
    <div className="grid gap-10">
      <div className="overflow-hidden rounded-card border border-border">
        <div className="flex items-center justify-between gap-4 border-b border-border bg-card px-4 py-3 text-card-foreground">
          <div className="min-w-0">
            <p className="truncate font-pack-heading tracking-tight">Thursday 14 May</p>
            <p className="truncate text-[0.8125rem] text-muted-foreground">Northgate Dental, 4 visits left today</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger
              className={"group flex h-10 shrink-0 items-center gap-2 rounded-button border border-input bg-background pl-1.5 pr-2.5 text-sm font-medium text-foreground " + focus}
            >
              <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-foreground text-[0.6875rem] font-semibold text-background">
                CO
              </span>
              <span className="hidden sm:inline">Dr Okafor</span>
              <span className="sr-only sm:hidden">Account, Dr Okafor</span>
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6.5L8 10.5l4-4" />
              </svg>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <AccountItems view={view} onView={setView} />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <ul>
          {patients.map((patient) => (
            <li key={patient.time} className="flex items-center gap-4 border-b border-border px-4 py-3 text-sm last:border-b-0">
              <span className="w-11 shrink-0 font-medium tabular-nums">{patient.time}</span>
              <span className="grid min-w-0 flex-1 gap-0.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:items-center sm:gap-4">
                <span className="truncate font-medium">{patient.name}</span>
                <span className="truncate text-[0.8125rem] text-muted-foreground sm:text-sm">{patient.kind}</span>
              </span>
              <span className="hidden w-24 text-muted-foreground md:block">{patient.clinician}</span>
              <span className="hidden w-16 tabular-nums text-muted-foreground sm:block">{patient.room}</span>
              <RowActions patient={patient} />
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-[auto_auto_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-wrap items-start gap-2">
          <DropdownMenuPanel className="w-64">
            <RowItems name="Amara Nwosu" room="Room 2" text email={false} active="room" />
          </DropdownMenuPanel>
          <DropdownMenuPanel className="min-w-44 sm:mt-[8.25rem]">
            <RoomItems room="Room 2" />
          </DropdownMenuPanel>
        </div>
        <DropdownMenuPanel className="w-64">
          <AccountItems view="day" />
        </DropdownMenuPanel>
        <div className="grid content-start gap-5 lg:pt-2">
          <Caption title="Open one from the list above.">
            The three dots on each row and the account button are working
            menus. The panels here are the same parts, shown still.
          </Caption>
          <Caption title="Keys">
            Arrows move, Right opens a submenu, typing jumps to an item,
            Escape closes.
          </Caption>
          <Caption title="Danger without red">
            Cancel visit sits last, under a rule, in a heavier weight.
          </Caption>
        </div>
      </div>
    </div>
  )
}
