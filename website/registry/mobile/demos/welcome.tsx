import * as React from "react"

import { Welcome } from "../welcome"

export default function WelcomeDemo() {
  // Get started and Sign in both start the tour again, so it can be stepped through twice.
  const [run, setRun] = React.useState(0)
  return <Welcome key={run} onGetStarted={() => setRun(run + 1)} onSignIn={() => setRun(run + 1)} />
}
