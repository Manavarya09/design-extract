"use client"

import * as React from "react"

import { Button } from "../button"
import { ToastCard, Toaster, toast } from "../toast"

const kinds = [
  {
    name: "Plain",
    note: "Something happened; nothing to do.",
    button: "Schedule a reminder",
    fire: () =>
      toast({
        title: "Reminder scheduled",
        description: "Amara Nwosu gets a text on Wed 13 May at 09:00.",
      }),
  },
  {
    name: "Success, with Undo",
    note: "A tick, and a way back for a few seconds.",
    button: "Move a visit",
    fire: () =>
      toast({
        variant: "success",
        title: "Visit moved to 11:30",
        description: "Dr Okafor, Room 2. Amara has been sent the new time.",
        action: {
          label: "Undo",
          altText: "Undo the move from the visit's page",
          onClick: () => toast({ title: "Move undone", description: "The visit is back at 10:30." }),
        },
      }),
  },
  {
    name: "Problem",
    note: "A dark edge, a heavier title, and it stays longer.",
    button: "Send a text that fails",
    fire: () =>
      toast({
        variant: "problem",
        title: "Text not delivered",
        description: "The carrier rejected the number for Tomas Lindqvist.",
        action: {
          label: "Edit number",
          altText: "Edit the number on the patient's page",
          onClick: () => toast({ title: "Opening Tomas Lindqvist" }),
        },
      }),
  },
]

export default function ToastDemo() {
  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="grid content-start gap-6">
        <div>
          <h3 className="text-xl font-pack-heading tracking-tight">Three kinds of message</h3>
          <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-muted-foreground">
            Fire one and it appears in the corner of the screen, is read out
            by a screen reader, and leaves after five seconds. The timer waits
            while you point at it.
          </p>
        </div>
        <ul className="overflow-hidden rounded-card border border-border">
          {kinds.map((kind) => (
            <li key={kind.name} className="flex flex-col items-start gap-x-4 gap-y-3 border-b border-border px-4 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium">{kind.name}</p>
                <p className="text-[0.8125rem] text-muted-foreground">{kind.note}</p>
              </div>
              <Button variant="outline" size="sm" onClick={kind.fire}>
                {kind.button}
              </Button>
            </li>
          ))}
        </ul>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-muted-foreground">
          <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-input px-1 font-sans text-[0.6875rem] font-medium">F8</kbd>
          jumps to the stack.
          <kbd className="inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-input px-1 font-sans text-[0.6875rem] font-medium">Esc</kbd>
          or a swipe dismisses.
        </p>
        <pre className="overflow-x-auto rounded-card border border-border bg-card p-4 font-mono text-[0.8125rem] leading-relaxed text-card-foreground">
          <code>{`toast({
  variant: "success",
  title: "Visit moved to 11:30",
  action: { label: "Undo", onClick: undo },
})`}</code>
        </pre>
      </div>

      <div className="relative flex min-h-[33rem] lg:min-h-[36rem] flex-col justify-end overflow-hidden rounded-card border border-border bg-background p-4 sm:items-end sm:p-6">
        <div aria-hidden="true" className="absolute inset-x-0 top-0 grid gap-3 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="h-8 w-28 rounded-button bg-card" />
            <span className="h-8 w-16 rounded-button bg-card" />
            <span className="ml-auto size-8 rounded-full bg-card" />
          </div>
          <div className="mt-2 grid gap-px overflow-hidden rounded-button border border-border bg-border">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((row) => (
              <div key={row} className="flex items-center gap-4 bg-background px-3 py-3">
                <span className="h-2.5 w-9 rounded-full bg-card" />
                <span className={"h-2.5 rounded-full bg-card " + ["w-32", "w-24", "w-36", "w-28", "w-32", "w-20", "w-28", "w-36", "w-24", "w-32"][row]} />
                <span className="ml-auto h-2.5 w-14 rounded-full bg-card" />
              </div>
            ))}
          </div>
        </div>
        <div className="relative grid w-full gap-2.5 sm:w-[23rem]">
          <ToastCard
            title="Reminder scheduled"
            description="Amara Nwosu gets a text on Wed 13 May at 09:00."
          />
          <ToastCard
            variant="problem"
            title="Text not delivered"
            description="The carrier rejected the number for Tomas Lindqvist."
            actionLabel="Edit number"
          />
          <ToastCard
            variant="success"
            title="Visit moved to 11:30"
            description="Dr Okafor, Room 2. Amara has been sent the new time."
            actionLabel="Undo"
          />
        </div>
      </div>

      <Toaster />
    </div>
  )
}
