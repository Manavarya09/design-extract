"use client"

import * as React from "react"

import {
  CommandPalette,
  CommandPalettePanel,
  type CommandPaletteGroup,
} from "../command-palette"

const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
)
const Person = ({ initials }: { initials: string }) => (
  <span className="grid size-5 place-items-center rounded-full border border-current text-[0.5625rem] font-semibold leading-none">
    {initials}
  </span>
)

const groups: CommandPaletteGroup[] = [
  {
    heading: "Commands",
    items: [
      { id: "book", label: "Book a visit", icon: <Icon d="M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2.5v3M10.5 2.5v3M8 8.75v3M6.5 10.25h3" />, shortcut: ["B"], keywords: ["new", "appointment"] },
      { id: "add", label: "Add a patient", icon: <Icon d="M6.5 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2 13.5c.4-2.4 2-3.6 4.5-3.6 1 0 1.9.2 2.6.6M12 9v4.5M9.75 11.25h4.5" />, shortcut: ["N"], keywords: ["new", "person"] },
      { id: "remind", label: "Send reminders now", hint: "9 people have not confirmed", icon: <Icon d="M4 11V7.5a4 4 0 0 1 8 0V11l1 1.5H3L4 11zM6.5 14h3" />, shortcut: ["⇧", "R"], keywords: ["text", "sms"] },
      { id: "print", label: "Print today's list", icon: <Icon d="M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z" />, shortcut: ["⌘", "P"] },
    ],
  },
  {
    heading: "Patients",
    items: [
      { id: "amara", label: "Amara Nwosu", hint: "Next visit Thu 14 May, 10:30", icon: <Person initials="AN" />, keywords: ["patient"] },
      { id: "tomas", label: "Tomas Lindqvist", hint: "First on the waiting list", icon: <Person initials="TL" />, keywords: ["patient"] },
      { id: "priya", label: "Priya Raman", hint: "Last seen 2 April", icon: <Person initials="PR" />, keywords: ["patient"] },
    ],
  },
  {
    heading: "Go to",
    items: [
      { id: "today", label: "Today", hint: "Calendar", icon: <Icon d="M3 8h9.5M9 4.5L12.5 8 9 11.5" />, shortcut: ["G", "T"] },
      { id: "waiting", label: "Waiting list", hint: "3 people", icon: <Icon d="M3 8h9.5M9 4.5L12.5 8 9 11.5" />, shortcut: ["G", "W"] },
      { id: "settings", label: "Clinic settings", hint: "Northgate Dental", icon: <Icon d="M3 8h9.5M9 4.5L12.5 8 9 11.5" />, shortcut: ["⌘", ","] },
    ],
  },
]

function Caption({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <p className="text-sm leading-relaxed text-muted-foreground">
      <span className="font-medium text-foreground">{title}</span> {children}
    </p>
  )
}

export default function CommandPaletteDemo() {
  const [last, setLast] = React.useState<string | null>(null)
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-b border-border pb-6">
        <CommandPalette
          groups={groups}
          placeholder="Search patients, or run a command"
          onSelect={(item) => setLast(item.label)}
          trigger={
            <button
              type="button"
              className="flex h-10 w-full max-w-xs items-center gap-2.5 rounded-button border border-input bg-background px-3 text-left text-sm text-muted-foreground hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14" />
              </svg>
              <span className="flex-1 truncate">Search or jump to</span>
              <span aria-hidden="true" className="flex gap-1">
                <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-input px-1 font-sans text-[0.6875rem] font-medium">⌘</kbd>
                <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-input px-1 font-sans text-[0.6875rem] font-medium">K</kbd>
              </span>
            </button>
          }
        />
        <p className="min-w-0 flex-1 basis-64 text-sm leading-relaxed text-muted-foreground" aria-live="polite">
          {last ? (
            <>
              <span className="font-medium text-foreground">You chose “{last}”.</span>{" "}
              Press Cmd+K or Ctrl+K to open it again.
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">Press Cmd+K or Ctrl+K,</span>{" "}
              or use the search button. The panels below are the same palette
              set on the page, and they filter as you type.
            </>
          )}
        </p>
      </div>

      <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <CommandPalettePanel
          groups={groups}
          label="Search, full list"
          placeholder="Search patients, or run a command"
          listClassName="max-h-none"
          onSelect={(item) => setLast(item.label)}
        />
        <div className="grid gap-4">
          <Caption title="Filtered.">Every word typed has to match the name, the detail or a keyword.</Caption>
          <CommandPalettePanel
            groups={groups}
            label="Search, filtered"
            defaultQuery="wait"
            onSelect={(item) => setLast(item.label)}
          />
          <Caption title="Nothing found.">The list says so in words and offers a way on.</Caption>
          <CommandPalettePanel
            groups={groups}
            label="Search, no results"
            defaultQuery="okonkwo"
            empty={(query) => (
              <>
                <p className="font-medium">No patient or command matches “{query}”</p>
                <p className="text-muted-foreground">Try a first name, or add them with “Add a patient”.</p>
              </>
            )}
          />
        </div>
      </div>
    </div>
  )
}
