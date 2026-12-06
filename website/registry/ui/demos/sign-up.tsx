"use client"

import * as React from "react"

import { SignUp } from "../sign-up"

export default function Demo() {
  const [status, setStatus] = React.useState("")

  // No network here: wait a moment, then answer the way a server would.
  async function createAccount() {
    setStatus("")
    await new Promise((resolve) => window.setTimeout(resolve, 1400))
    setStatus("Account created. Check your inbox to confirm the address.")
  }

  return (
    <SignUp
      brand="Harbor"
      defaultValues={{
        name: "Amara Diallo",
        email: "amara@northgatedental.com",
        clinic: "Northgate Dental",
        password: "harbor-Tide",
      }}
      onSubmit={createAccount}
      status={status}
    />
  )
}
