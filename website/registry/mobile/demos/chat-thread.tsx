import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { ChatThread, type ChatThreadMessage } from "../chat-thread"

const START: ChatThreadMessage[] = [
  { id: "1", day: "Today", place: { name: "Hollow Pine car park", detail: "Start of the ridge path, 1.2 km" }, text: "Meet here on Saturday?", time: "9:12" },
  { id: "2", mine: true, text: "Yes. It stays dry until four.", time: "9:20", liked: 1 },
  { id: "3", plan: { title: "Ridge walk", when: "Saturday, 8:00", going: ["NH", "TK"] }, time: "9:22" },
  { id: "4", mine: true, voice: 14, time: "9:38" },
  { id: "5", photos: [{ uri: photo("mountain-ridge", true), label: photoAlt("mountain-ridge") }, { uri: photo("cloud-peak", true), label: photoAlt("cloud-peak") }], text: "The view from the top last spring.", time: "9:40" },
]

const REPLIES = ["Perfect. See you at eight.", "Noted. I will pack the map too.", "Sounds good to me."]

export default function ChatThreadDemo() {
  const [messages, setMessages] = React.useState(START)
  const [receipt, setReceipt] = React.useState("Read 9:38")
  const [typing, setTyping] = React.useState(false)
  const [answers, setAnswers] = React.useState<Record<string, "yes" | "no">>({})
  const [playing, setPlaying] = React.useState<string | undefined>()

  // What you send is added at once and marked delivered. A moment later Noor reads it, types, and answers.
  const send = (text: string) => {
    const turn = messages.length
    setMessages((all) => [...all, { id: `mine-${turn}`, mine: true, text, time: "9:41" }])
    setReceipt("Delivered")
    setTimeout(() => {
      setReceipt("Read 9:41")
      setTyping(true)
    }, 700)
    setTimeout(() => {
      setTyping(false)
      setMessages((all) => [...all, { id: `reply-${turn}`, text: REPLIES[turn % REPLIES.length], time: "9:41" }])
    }, 2400)
  }

  return (
    <ChatThread
      messages={messages}
      receipt={receipt}
      typing={typing}
      answers={answers}
      onAnswer={(id, a) => setAnswers({ ...answers, [id]: a })}
      playing={playing}
      onPlay={(id) => setPlaying(playing === id ? undefined : id)}
      onSend={send}
    />
  )
}
