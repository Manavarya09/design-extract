"use client"

import * as React from "react"

import { BillingCard } from "../billing-card"

export default function Demo() {
  const [message, setMessage] = React.useState("")

  return (
    <div>
      <BillingCard
        account="Northgate Dental"
        currentPlanId="clinic"
        renewsOn="1 June 2026"
        nextInvoice="$49.00"
        usagePeriod="May 2026"
        seats={{ used: 9, total: 12 }}
        // No network here: wait a moment, the way a plan change would.
        onChangePlan={async (plan) => {
          setMessage("")
          await new Promise((resolve) => window.setTimeout(resolve, 1200))
          setMessage(`A real app would now confirm the move to the ${plan === "group" ? "Group" : "Solo"} plan.`)
        }}
        onManageSeats={() => setMessage("A real app would open the seats list.")}
        onUpdatePayment={() => setMessage("A real app would open the card form from its payment provider.")}
        onCancelPlan={() => setMessage("A real app would ask why, then confirm the cancellation.")}
      />
      <p role="status" className="mt-4 text-sm font-medium text-foreground empty:hidden">
        {message || null}
      </p>
    </div>
  )
}
