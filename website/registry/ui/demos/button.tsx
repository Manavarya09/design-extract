"use client"

import * as React from "react"

import { Button } from "../button"

const Arrow = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
)
const Plus = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M8 3v10M3 8h10" />
  </svg>
)

export default function ButtonDemo() {
  const [saving, setSaving] = React.useState(false)
  const save = () => {
    setSaving(true)
    window.setTimeout(() => setSaving(false), 1600)
  }
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center gap-3">
        <Button>Book a visit</Button>
        <Button variant="inverted">Confirm</Button>
        <Button variant="secondary">Reschedule</Button>
        <Button variant="outline">Cancel visit</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="link">See all times</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" leading={Plus}>Add patient</Button>
        <Button trailing={Arrow}>Continue</Button>
        <Button size="lg" variant="outline" trailing={Arrow}>Open the calendar</Button>
        <Button size="icon" variant="outline" aria-label="Add">{Plus}</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button loading={saving} loadingLabel="Saving" onClick={save}>
          Save changes
        </Button>
        <Button loading variant="outline">Sending</Button>
        <Button disabled>Not available</Button>
        <Button asChild variant="secondary">
          <a href="#link">A link, styled as a button</a>
        </Button>
      </div>
    </div>
  )
}
