import * as React from "react"

import { PermissionPrompt } from "../permission-prompt"

export default function PermissionPromptDemo() {
  const [granted, setGranted] = React.useState(false)
  return <PermissionPrompt granted={granted} onAllow={() => setGranted(true)} onSkip={() => setGranted(false)} onContinue={() => setGranted(false)} />
}
