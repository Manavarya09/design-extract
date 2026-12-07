import * as React from "react"

import { EmptyState, type EmptyStateProps } from "../empty-state"

// Each tab is empty in its own way; pressing a tab shows that one.
const PAGES: Record<string, EmptyStateProps> = {
  trips: {
    screenTitle: "Trips",
    icon: "compass",
    heading: "No trips yet",
    body: "Plan your first trip and its days, places and tickets will be kept here.",
    actionLabel: "Plan a trip",
    linkLabel: "Import a booking from email",
  },
  saved: {
    screenTitle: "Saved",
    icon: "bookmark",
    heading: "Nothing saved",
    body: "Press the bookmark on a place you like and it will wait for you here.",
    actionLabel: "Browse places",
    linkLabel: "See what friends saved",
  },
  inbox: {
    screenTitle: "Inbox",
    icon: "chat",
    heading: "No messages",
    body: "Notes from hosts and the people you travel with will arrive here.",
    actionLabel: "Invite a travel partner",
    linkLabel: undefined,
  },
  you: {
    screenTitle: "You",
    icon: "pin",
    heading: "No places visited",
    body: "Finish a trip and the places you went will be added to your map.",
    actionLabel: "Add a past trip",
    linkLabel: "Set your home city",
  },
}

export default function EmptyStateDemo() {
  const [tab, setTab] = React.useState("trips")
  return <EmptyState {...PAGES[tab]} activeTab={tab} onTabPress={setTab} onAction={() => setTab(tab === "trips" ? "saved" : "trips")} />
}
