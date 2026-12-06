import * as React from "react"

import { Welcome } from "../welcome"

export default function WelcomeDemo() {
  // Pressing either button starts the tour again from the page it names.
  const [run, setRun] = React.useState({ key: 0, page: 0 })
  return (
    <Welcome
      key={run.key}
      initialPage={run.page}
      onGetStarted={() => setRun({ key: run.key + 1, page: 0 })}
      onSignIn={() => setRun({ key: run.key + 1, page: 2 })}
    />
  )
}
