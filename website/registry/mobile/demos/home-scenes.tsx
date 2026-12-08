import * as React from "react"

import { HomeScenes, type HomeScenesDevice } from "../home-scenes"

const DEVICES: HomeScenesDevice[] = [
  { id: "ceiling", name: "Ceiling lights", room: "living", icon: "bolt", level: 40, unit: "% bright" },
  { id: "blinds", name: "Window blinds", room: "living", icon: "menu", level: 70, unit: "% open" },
  { id: "speaker", name: "Shelf speaker", room: "living", icon: "music", level: 25, unit: "% volume" },
  { id: "bedside", name: "Bedside lamp", room: "bedroom", icon: "moon", level: 0, unit: "% bright" },
  { id: "shades", name: "Bedroom shades", room: "bedroom", icon: "menu", level: 0, unit: "% open" },
  { id: "pendants", name: "Counter pendants", room: "kitchen", icon: "bolt", level: 60, unit: "% bright" },
]

// The levels each scene sets. Devices it leaves out keep theirs.
const SCENES: Record<string, Record<string, number>> = {
  wake: { bedside: 30, shades: 100, pendants: 80, ceiling: 0, speaker: 15, blinds: 100 },
  focus: { ceiling: 90, blinds: 100, speaker: 10 },
  movie: { ceiling: 40, blinds: 70, speaker: 25, pendants: 0 },
  away: { ceiling: 0, blinds: 0, speaker: 0, bedside: 0, shades: 0, pendants: 0 },
}

export default function HomeScenesDemo() {
  const [room, setRoom] = React.useState("all")
  const [scene, setScene] = React.useState<string | undefined>("movie")
  const [devices, setDevices] = React.useState(DEVICES)
  // "All rooms" lists the living room's devices, so the screen stays short; a room shows its own.
  const shown = room === "all" ? devices.filter((d) => d.room === "living") : devices

  return (
    <HomeScenes
      room={room}
      onRoomChange={setRoom}
      scene={scene}
      onSceneChange={(id) => {
        setScene(id)
        const levels = SCENES[id] ?? {}
        setDevices((list) => list.map((d) => (d.id in levels ? { ...d, level: levels[d.id] } : d)))
      }}
      devices={shown}
      onLevelChange={(id, level) => {
        setScene(undefined)
        setDevices((list) => list.map((d) => (d.id === id ? { ...d, level } : d)))
      }}
    />
  )
}
