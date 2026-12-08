import * as React from "react"

import { WeatherToday } from "../weather-today"

export default function WeatherTodayDemo() {
  const [unit, setUnit] = React.useState<"c" | "f">("c")
  return (
    <WeatherToday
      place="Porto"
      date="Tuesday 8 December"
      temp={14}
      sky="partly"
      condition="Partly cloudy"
      high={17}
      low={9}
      feelsLike={12}
      outlook="Showers from 4 pm, clearing by 7 pm. A dry, bright weekend."
      unit={unit}
      onUnitChange={setUnit}
      hours={[
        { time: "Now", sky: "partly", temp: 14 },
        { time: "13:00", sky: "partly", temp: 15 },
        { time: "14:00", sky: "sun", temp: 16 },
        { time: "15:00", sky: "cloud", temp: 16, rain: 0.3 },
        { time: "16:00", sky: "rain", temp: 14, rain: 0.6 },
        { time: "17:00", sky: "rain", temp: 13, rain: 0.5 },
        { time: "18:00", sky: "cloud", temp: 12, rain: 0.2 },
        { time: "19:00", sky: "moon", temp: 11 },
        { time: "20:00", sky: "moon", temp: 10 },
        { time: "21:00", sky: "moon", temp: 10 },
      ]}
      days={[
        { id: "tue", name: "Today", sky: "partly", low: 9, high: 17, rain: 0.6 },
        { id: "wed", name: "Wed", sky: "rain", low: 10, high: 14, rain: 0.8 },
        { id: "thu", name: "Thu", sky: "cloud", low: 8, high: 13 },
        { id: "fri", name: "Fri", sky: "sun", low: 6, high: 15 },
        { id: "sat", name: "Sat", sky: "sun", low: 7, high: 18 },
        { id: "sun", name: "Sun", sky: "partly", low: 9, high: 17 },
        { id: "mon", name: "Mon", sky: "rain", low: 11, high: 15, rain: 0.7 },
      ]}
      air={32}
      airNote="Clean air. Fine for a long run by the river."
      wind={18}
      gusts={31}
      windFrom={315}
      uv={3}
    />
  )
}
