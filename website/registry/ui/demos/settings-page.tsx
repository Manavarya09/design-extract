"use client"

import * as React from "react"

import { SettingsPage, type SettingsValues } from "../settings-page"

const stored: SettingsValues = {
  name: "Ngozi Okafor",
  email: "ngozi@northgatedental.com",
  notifications: { booked: true, cancelled: true, waiting: false, summary: true },
  reminderLead: "24h",
  template: "Hi {patient}, this is a reminder of your visit to {clinic} on {time}. Reply C to confirm or R to move it.",
}

// Two things already changed, so the save bar is on show from the start.
const edited: SettingsValues = {
  ...stored,
  notifications: { ...stored.notifications, waiting: true },
  reminderLead: "48h",
}

export default function Demo() {
  return (
    <SettingsPage
      account="Northgate Dental"
      defaultValues={edited}
      savedValues={stored}
      // No network here: wait a moment, the way a save would.
      onSave={() => new Promise<void>((resolve) => window.setTimeout(resolve, 1200))}
    />
  )
}
