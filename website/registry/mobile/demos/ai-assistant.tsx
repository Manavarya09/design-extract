import * as React from "react"

import { AiAssistant, type AssistantMessage } from "../ai-assistant"

const ANSWERS: Record<string, string> = {
  "Hold the 7:40 nonstop": "Done. Seat 14A on the Tagus Air nonstop is held at $389 until 9:14 am tomorrow. Nothing is charged until you confirm.",
  "Show evening flights": "There are two after 5 pm: Northline at 6:10 pm for $356 with one stop in Reykjavik, and Tagus Air at 9:45 pm nonstop for $371, landing at 9:20 am.",
  "Add a hotel near Baixa": "Casa Prata on Rua Augusta has a double for the 18th to the 21st at $142 a night, a six-minute walk from the Baixa-Chiado metro.",
}

export default function AiAssistantDemo() {
  const [selected, setSelected] = React.useState("tp218")
  const [more, setMore] = React.useState<AssistantMessage[]>([])
  const [model, setModel] = React.useState("Atlas 4")

  const send = (text: string) => {
    const id = String(Date.now())
    setMore((list) => [...list, { id: `u${id}`, role: "user", text }])
    setTimeout(() => setMore((list) => [...list, { id: `a${id}`, role: "assistant", text: ANSWERS[text] ?? "Sure. I will look into that and come back with options in a moment." }]), 700)
  }

  return (
    <AiAssistant
      model={model}
      onModel={() => setModel(model === "Atlas 4" ? "Atlas 4 Mini" : "Atlas 4")}
      selected={selected}
      onSelectFlight={setSelected}
      more={more}
      onSend={send}
      onNewChat={() => setMore([])}
    />
  )
}
