import * as React from "react"

import { photo } from "../../preview/photos"
import { Welcome, type WelcomePage } from "../welcome"

const PAGES: WelcomePage[] = [
  { title: "Every booking in one place", body: "Tables, classes and call-backs sit on one day view, so nothing gets double booked.", art: "schedule", image: photo("coffee-cup") },
  { title: "Reminders send themselves", body: "Guests get a text the day before. You hear about it only when someone cancels.", art: "reminders", image: photo("latte") },
  { title: "See how the week went", body: "Busy hours, no-shows and regulars, added up every Sunday night.", art: "chart", image: photo("coffee-beans") },
]

export default function WelcomeDemo() {
  // Pressing either button starts the tour again from the page it names.
  const [run, setRun] = React.useState({ key: 0, page: 0 })
  return (
    <Welcome
      key={run.key}
      pages={PAGES}
      initialPage={run.page}
      onGetStarted={() => setRun({ key: run.key + 1, page: 0 })}
      onSignIn={() => setRun({ key: run.key + 1, page: 2 })}
    />
  )
}
