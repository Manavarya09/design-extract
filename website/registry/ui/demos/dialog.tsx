"use client"

import * as React from "react"

import { Button } from "../button"
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "../dialog"

const icon = { viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const

const CalendarOff = (
  <svg {...icon}>
    <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
    <path d="M3 8.5h14M7 3v3M13 3v3M8.2 11l3.6 3.6M11.8 11l-3.6 3.6" />
  </svg>
)
const PersonPlus = (
  <svg {...icon}>
    <circle cx="8" cy="7" r="3" />
    <path d="M2.5 16.5c.6-3 2.7-4.5 5.5-4.5 1.4 0 2.6.4 3.6 1.1M15 6.5v5M12.5 9h5" />
  </svg>
)
const Queue = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 shrink-0">
    <path d="M2.5 4h7M2.5 8h7M2.5 12h4M11 9.5l2.5 2.5L11 14.5" />
  </svg>
)
const Alert = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-4 shrink-0">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.5M8 11v.01" />
  </svg>
)

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const field =
  "h-10 w-full rounded-button border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground " + focus

const reasons = [
  { value: "patient", label: "The patient asked to cancel", hint: "No fee, more than 24 hours ahead" },
  { value: "clinician", label: "The clinician is not available", hint: "We text an apology and a link to rebook" },
  { value: "mistake", label: "It was booked by mistake", hint: "Nothing is sent to the patient" },
]

function CancelVisit({ footer }: { footer: React.ReactNode }) {
  const name = React.useId()
  const [reason, setReason] = React.useState("patient")
  return (
    <>
      <DialogHeader icon={CalendarOff}>
        <DialogTitle>Cancel this visit?</DialogTitle>
        <DialogDescription>
          Amara Nwosu, Thursday 14 May at 10:30 with Dr Okafor in Room 2.
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Reason</legend>
          {reasons.map((option) => (
            <label
              key={option.value}
              className={
                "flex cursor-pointer items-start gap-3 rounded-button border px-3 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring " +
                (reason === option.value ? "border-foreground" : "border-input")
              }
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={reason === option.value}
                onChange={() => setReason(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={
                  "mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border " +
                  (reason === option.value ? "border-foreground" : "border-input")
                }
              >
                {reason === option.value ? <span className="size-2 rounded-full bg-foreground" /> : null}
              </span>
              <span className="grid gap-0.5">
                <span className="font-medium leading-5">{option.label}</span>
                <span className="text-[0.8125rem] text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div className="flex gap-3 rounded-button bg-foreground px-3.5 py-3 text-background">
          {Queue}
          <p className="text-[0.8125rem] leading-relaxed">
            <span className="font-semibold">The 10:30 slot goes to the waiting list.</span>{" "}
            Three people are waiting for Dr Okafor. Tomas Lindqvist is first and
            has 30 minutes to accept.
          </p>
        </div>
      </DialogBody>
      <DialogFooter>{footer}</DialogFooter>
    </>
  )
}

function AddPatient({ footer }: { footer: React.ReactNode }) {
  const id = React.useId()
  return (
    <>
      <DialogHeader icon={PersonPlus}>
        <DialogTitle>Add a patient</DialogTitle>
        <DialogDescription>
          They can be booked straight away. Everything here can be changed later.
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor={`${id}first`} className="font-medium">First name</label>
            <input id={`${id}first`} className={field} defaultValue="Priya" autoComplete="off" />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}last`} className="font-medium">Last name</label>
            <input id={`${id}last`} className={field} defaultValue="Raman" autoComplete="off" />
          </div>
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}mobile`} className="font-medium">Mobile number</label>
          <input
            id={`${id}mobile`}
            type="tel"
            className={field + " border-foreground"}
            defaultValue="07700 9001"
            aria-invalid="true"
            aria-describedby={`${id}mobile-error`}
            autoComplete="off"
          />
          <p id={`${id}mobile-error`} className="flex items-center gap-1.5 text-[0.8125rem] font-medium">
            {Alert}
            That number is too short. A UK mobile has 11 digits.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor={`${id}dob`} className="font-medium">Date of birth</label>
            <input id={`${id}dob`} className={field + " tabular-nums"} placeholder="DD / MM / YYYY" inputMode="numeric" autoComplete="off" />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}clinician`} className="font-medium">Usual clinician</label>
            <select id={`${id}clinician`} className={field} defaultValue="okafor">
              <option value="okafor">Dr Okafor</option>
              <option value="haddad">Dr Haddad</option>
              <option value="any">No preference</option>
            </select>
          </div>
        </div>
        <label className="flex cursor-pointer items-start gap-3 border-t border-border pt-4">
          <input type="checkbox" defaultChecked className="peer sr-only" />
          <span
            aria-hidden="true"
            className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border border-input text-background peer-checked:border-foreground peer-checked:bg-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
          </span>
          <span className="grid gap-0.5">
            <span className="font-medium leading-5">Send text reminders</span>
            <span className="text-[0.8125rem] text-muted-foreground">
              One the day before each visit, with a link to confirm or move it.
            </span>
          </span>
        </label>
      </DialogBody>
      <DialogFooter>
        <p className="text-[0.8125rem] text-muted-foreground sm:mr-auto">Saved to Northgate Dental</p>
        {footer}
      </DialogFooter>
    </>
  )
}

export default function DialogDemo() {
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-b border-border pb-6">
        <p className="max-w-[46ch] text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Two working dialogs.</span>{" "}
          Focus moves in and stays in, Escape closes, and focus returns to the
          button that opened it. The panels below are the same parts, shown still.
        </p>
        <div className="flex flex-wrap gap-3 sm:ml-auto">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Cancel a visit</Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <CancelVisit
                footer={
                  <>
                    <DialogClose asChild>
                      <Button variant="outline">Keep the visit</Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button variant="inverted" className="font-semibold">Cancel the visit</Button>
                    </DialogClose>
                  </>
                }
              />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button>Add a patient</Button>
            </DialogTrigger>
            <DialogContent size="md">
              <AddPatient
                footer={
                  <>
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button>Add patient</Button>
                    </DialogClose>
                  </>
                }
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
        <DialogPanel size="sm" className="max-w-none sm:max-w-md lg:max-w-none">
          <CancelVisit
            footer={
              <>
                <Button variant="outline">Keep the visit</Button>
                <Button variant="inverted" className="font-semibold">Cancel the visit</Button>
              </>
            }
          />
        </DialogPanel>
        <DialogPanel size="md" className="max-w-none sm:max-w-lg lg:max-w-none">
          <AddPatient
            footer={
              <>
                <Button variant="outline">Cancel</Button>
                <Button>Add patient</Button>
              </>
            }
          />
        </DialogPanel>
      </div>
    </div>
  )
}
