"use client"

import * as React from "react"

import { SignIn, type SignInValues } from "../sign-in"

export default function Demo() {
  const [status, setStatus] = React.useState("")

  // No network here: wait a moment, then answer the way a server would.
  async function signIn(values: SignInValues) {
    setStatus("")
    await new Promise((resolve) => window.setTimeout(resolve, 1400))
    if (values.password.length < 8)
      return { password: "That password does not match this email. Try again or reset it." }
    setStatus("Signed in. Opening Northgate Dental.")
  }

  return (
    <SignIn
      brand="Harbor"
      title="Sign in to your clinic"
      description="Use the email Northgate Dental invited you with."
      defaultEmail="amara@northgatedental.com"
      onSubmit={signIn}
      onSingleSignOn={() => setStatus("Single sign-on would open your clinic's identity provider.")}
      status={status}
    />
  )
}
