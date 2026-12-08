import * as React from "react"

import { EventTickets } from "../event-tickets"

export default function EventTicketsDemo() {
  const [ticket, setTicket] = React.useState("hp")
  const [wallet, setWallet] = React.useState<string[]>([])
  // Each ticket goes into the wallet on its own; Back empties it, so it can be tried again.
  return <EventTickets ticket={ticket} onTicketChange={setTicket} inWallet={wallet.includes(ticket)} onAddToWallet={() => setWallet([...wallet, ticket])} onBack={() => setWallet([])} />
}
