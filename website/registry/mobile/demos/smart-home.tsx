import * as React from "react"

import { SmartHome, type SmartHomeDevice } from "../smart-home"

const DEVICES: SmartHomeDevice[] = [
  { id: "lamp", name: "Floor lamp", room: "living", on: true, detail: "60% bright", icon: "bolt" },
  { id: "speaker", name: "Speaker", room: "living", on: false, detail: "Playing", icon: "music" },
  { id: "door", name: "Front door", room: "living", on: true, detail: "Locked", icon: "lock" },
  { id: "camera", name: "Porch camera", room: "living", on: false, detail: "Recording", icon: "camera" },
  { id: "counter", name: "Counter lights", room: "kitchen", on: true, detail: "Warm white", icon: "bolt" },
  { id: "kettle", name: "Kettle", room: "kitchen", on: false, detail: "Heating", icon: "flame" },
  { id: "radio", name: "Radio", room: "kitchen", on: false, detail: "Playing", icon: "music" },
  { id: "bedside", name: "Bedside lamp", room: "bedroom", on: false, detail: "30% bright", icon: "moon" },
  { id: "heater", name: "Heater", room: "bedroom", on: true, detail: "Low", icon: "flame" },
  { id: "desk", name: "Desk lamp", room: "office", on: true, detail: "Daylight", icon: "bolt" },
  { id: "router", name: "Router", room: "office", on: true, detail: "Online", icon: "globe" },
]

// What each scene leaves switched on, and where it sets the thermostat.
const SCENES: Record<string, { on: string[]; target: number }> = {
  morning: { on: ["counter", "kettle", "radio", "door", "router"], target: 21 },
  movie: { on: ["speaker", "door", "router"], target: 22 },
  away: { on: ["door", "camera", "router"], target: 17 },
  sleep: { on: ["bedside", "door", "camera", "router"], target: 18.5 },
}

export default function SmartHomeDemo() {
  const [room, setRoom] = React.useState("living")
  const [devices, setDevices] = React.useState(DEVICES)
  const [target, setTarget] = React.useState(21)
  const [scene, setScene] = React.useState<string | undefined>()

  return (
    <SmartHome
      room={room}
      onRoomChange={setRoom}
      devices={devices}
      onDeviceChange={(id, on) => {
        setScene(undefined)
        setDevices((list) => list.map((d) => (d.id === id ? { ...d, on } : d)))
      }}
      thermostat={{ label: "Thermostat", target, current: 19.5, min: 16, max: 28, step: 0.5 }}
      onTargetChange={(next) => {
        setScene(undefined)
        setTarget(next)
      }}
      scene={scene}
      onSceneChange={(id) => {
        const next = SCENES[id]
        if (!next) return
        setScene(id)
        setTarget(next.target)
        setDevices((list) => list.map((d) => ({ ...d, on: next.on.includes(d.id) })))
      }}
    />
  )
}
