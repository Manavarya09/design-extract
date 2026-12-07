import * as React from "react"

import {
  Checkbox,
  Field,
  Input,
  Radio,
  RadioGroup,
  Switch,
  Textarea,
} from "../input"

function Icon({ d, children }: { d?: string; children?: React.ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {d ? <path d={d} /> : children}
    </svg>
  )
}

const Mail = (
  <Icon>
    <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="1.5" />
    <path d="m2.5 4.5 5.5 4 5.5-4" />
  </Icon>
)
const Lock = (
  <Icon>
    <rect x="3.25" y="7.25" width="9.5" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </Icon>
)
const Calendar = (
  <Icon>
    <rect x="2.25" y="3.25" width="11.5" height="10.5" rx="1.5" />
    <path d="M2.5 6.75h11M5.5 1.75v3M10.5 1.75v3" />
  </Icon>
)

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function FormFieldsDemo() {
  return (
    <form
      noValidate
      className="overflow-hidden rounded-card border border-border bg-card text-card-foreground"
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-border px-5 py-5 sm:px-8">
        <div>
          <h2 className="text-xl font-pack-heading">New patient</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Northgate Dental. The patient gets a text to confirm their details.
          </p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">Record 00482</p>
      </header>

      <div className="grid lg:grid-cols-2">
        <div className="grid content-start gap-5 px-5 py-6 sm:px-8 sm:py-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="First name" required>
              <Input name="first" autoComplete="given-name" defaultValue="Amara" />
            </Field>
            <Field label="Last name" required>
              <Input name="last" autoComplete="family-name" defaultValue="Lindqvist" />
            </Field>
          </div>

          <Field
            label="Email"
            hint="Visit reminders and receipts go to this address."
          >
            <Input
              name="email"
              type="email"
              autoComplete="email"
              leading={Mail}
              placeholder="name@example.com"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Mobile"
              required
              error="Enter all 10 digits after the 0."
            >
              <Input
                name="mobile"
                type="tel"
                inputMode="tel"
                leading="+44"
                defaultValue="07700 9001"
              />
            </Field>
            <Field label="Date of birth" required>
              <Input
                name="born"
                leading={Calendar}
                defaultValue="14 March 1988"
                autoComplete="bday"
              />
            </Field>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="First visit length">
              <Input
                name="length"
                inputMode="numeric"
                defaultValue="45"
                trailing="min"
                className="tabular-nums"
              />
            </Field>
            <Field label="Record number" disabled hint="Set when you save.">
              <Input name="record" defaultValue="00482" trailing={Lock} className="tabular-nums" />
            </Field>
          </div>

          <Field label="Address">
            <Input
              name="address"
              autoComplete="street-address"
              defaultValue="22 Alder Row, Northgate, NG4 2PL"
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Emergency contact" note="Optional">
              <Input name="contact" placeholder="Full name" />
            </Field>
            <Field label="Their phone" note="Optional">
              <Input name="contact-phone" type="tel" leading="+44" placeholder="07700 900000" />
            </Field>
          </div>

          <Field
            label="Notes for the clinician"
            note="Optional"
            hint="Seen by Dr Okafor before the visit, never by the patient."
          >
            <Textarea
              name="notes"
              rows={3}
              defaultValue="Nervous about injections. Prefers morning visits and a call rather than a text if we run late."
            />
          </Field>
        </div>

        <div className="grid content-start gap-7 border-t border-border px-5 py-6 sm:px-8 sm:py-8 lg:border-t-0 lg:border-l">
          <Field
            group
            label="Send reminders by"
            hint="One reminder two days before, one on the morning."
          >
            <RadioGroup name="reminders" defaultValue="text" className="mt-1.5">
              <Radio value="text" label="Text message" description="To the mobile number on the left." />
              <Radio value="email" label="Email" description="Needs an email address." />
              <Radio value="call" label="Phone call" description="The front desk rings the day before." />
              <Radio value="post" label="Letter" description="Not offered at this clinic." disabled />
            </RadioGroup>
          </Field>

          <fieldset className="grid gap-3 border-t border-border pt-6">
            <legend className="sr-only">Consent</legend>
            <p aria-hidden="true" className="text-sm font-medium">Consent</p>
            <Checkbox
              name="privacy"
              defaultChecked
              label="Has read the privacy notice"
              description="Signed at the front desk on 11 May 2026."
            />
            <Checkbox
              name="share"
              label="Share records with their doctor"
              description="Dr Reyes at Harcourt Street Surgery."
            />
            <Checkbox
              name="family"
              defaultChecked="indeterminate"
              label="Book for family members"
              description="Allowed for one of two children so far."
            />
            <Checkbox
              name="research"
              disabled
              label="Take part in research"
              description="Closed to new patients this year."
            />
          </fieldset>

          <div className="grid gap-4 border-t border-border pt-6">
            <Switch
              name="waiting"
              defaultChecked
              side="end"
              label="Add to the waiting list"
              description="Offer earlier visits when someone cancels."
            />
            <Switch
              name="online"
              side="end"
              label="Allow online booking"
              description="They can pick their own times in the patient app."
            />
            <Switch
              name="deposit"
              side="end"
              disabled
              label="Ask for a deposit"
              description="Turn on card payments in settings first."
            />
          </div>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-8">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Icon>
            <path d="M8 2 14.5 13.5h-13L8 2Z" />
            <path d="M8 6.5v3M8 11.5v.01" />
          </Icon>
          One field needs fixing before you can save.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={`inline-flex h-10 items-center rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground ${focus}`}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground ${focus}`}
          >
            Save patient
          </button>
        </div>
      </footer>
    </form>
  )
}
