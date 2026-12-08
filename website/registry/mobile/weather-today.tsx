// designlang mobile: Weather today.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the drawn sky, the wind dial and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type Sky = "sun" | "partly" | "cloud" | "rain" | "moon"

export type WeatherHour = {
  /** "Now", "15:00". */
  time: string
  sky: Sky
  /** Degrees Celsius. */
  temp: number
  /** Chance of rain from 0 to 1, shown when it is 0.2 or more. */
  rain?: number
}

export type WeatherDay = {
  id: string
  /** "Today", "Wed". */
  name: string
  sky: Sky
  /** Degrees Celsius. */
  low: number
  high: number
  rain?: number
}

export type WeatherTodayProps = {
  place?: string
  /** "Tuesday 8 December". */
  date?: string
  /** Degrees Celsius; the screen converts them for Fahrenheit. */
  temp?: number
  sky?: Sky
  /** "Partly cloudy". */
  condition?: string
  high?: number
  low?: number
  feelsLike?: number
  /** One line about the day ahead. */
  outlook?: string
  unit?: "c" | "f"
  onUnitChange?: (unit: "c" | "f") => void
  hours?: WeatherHour[]
  days?: WeatherDay[]
  /** The air quality index, 0 to 250. */
  air?: number
  airNote?: string
  /** Kilometres an hour, and the direction it blows from, in degrees from north. */
  wind?: number
  gusts?: number
  windFrom?: number
  uv?: number
  onMenu?: () => void
}

const HOURS: WeatherHour[] = [
  { time: "Now", sky: "partly", temp: 14 },
  { time: "13:00", sky: "partly", temp: 15 },
  { time: "14:00", sky: "sun", temp: 16 },
  { time: "15:00", sky: "cloud", temp: 16, rain: 0.3 },
  { time: "16:00", sky: "rain", temp: 14, rain: 0.6 },
  { time: "17:00", sky: "rain", temp: 13, rain: 0.5 },
  { time: "18:00", sky: "cloud", temp: 12, rain: 0.2 },
  { time: "19:00", sky: "moon", temp: 11 },
  { time: "20:00", sky: "moon", temp: 10 },
]

const DAYS: WeatherDay[] = [
  { id: "tue", name: "Today", sky: "partly", low: 9, high: 17, rain: 0.6 },
  { id: "wed", name: "Wed", sky: "rain", low: 10, high: 14, rain: 0.8 },
  { id: "thu", name: "Thu", sky: "cloud", low: 8, high: 13 },
  { id: "fri", name: "Fri", sky: "sun", low: 6, high: 15 },
  { id: "sat", name: "Sat", sky: "sun", low: 7, high: 18 },
  { id: "sun", name: "Sun", sky: "partly", low: 9, high: 17 },
  { id: "mon", name: "Mon", sky: "rain", low: 11, high: 15, rain: 0.7 },
]

const NAMES: Record<Sky, string> = { sun: "sunny", partly: "partly cloudy", cloud: "cloudy", rain: "rain", moon: "clear" }
const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]

const CLOUD = "M34 84H90A17 17 0 0 0 90 50A25 25 0 0 0 43 46A19 19 0 0 0 34 84Z"
const BACK_CLOUD = "M58 60H100A12 12 0 0 0 100 36A18 18 0 0 0 66 33A14 14 0 0 0 58 60Z"

// The sky, drawn on a 120 by 100 grid.
function SkyDrawing({ sky, className = "size-8" }: { sky: Sky; className?: string }) {
  const sun = (cx: number, cy: number, r: number) => (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const t = (a * Math.PI) / 180
        return <Path key={a} d={`M${(cx + Math.sin(t) * (r + 7)).toFixed(1)} ${(cy - Math.cos(t) * (r + 7)).toFixed(1)}L${(cx + Math.sin(t) * (r + 15)).toFixed(1)} ${(cy - Math.cos(t) * (r + 15)).toFixed(1)}`} strokeWidth={6} strokeLinecap="round" className="stroke-primary" />
      })}
      <Circle cx={cx} cy={cy} r={r} className="fill-primary" />
    </>
  )
  return (
    <Svg viewBox="0 0 120 100" fill="none" className={className}>
      {sky === "sun" ? sun(60, 50, 24) : null}
      {sky === "partly" ? sun(74, 38, 20) : null}
      {sky === "moon" ? <Path d="M78 70A30 30 0 0 1 50 22A30 30 0 1 0 78 70Z" className="fill-foreground" /> : null}
      {sky === "cloud" || sky === "rain" ? <Path d={BACK_CLOUD} className="fill-muted-foreground" opacity={0.55} /> : null}
      {sky === "partly" || sky === "cloud" || sky === "rain" ? <Path d={CLOUD} strokeWidth={3} className="fill-muted stroke-foreground" /> : null}
      {sky === "rain" ? [40, 58, 76].map((x) => <Path key={x} d={`M${x} 90L${x - 5} 99`} strokeWidth={6} strokeLinecap="round" className="stroke-primary" />) : null}
    </Svg>
  )
}

const pct = (n: number) => `${Math.round(n * 100)}%`

export function WeatherToday({
  place = "Porto",
  date = "Tuesday 8 December",
  temp = 14,
  sky = "partly",
  condition = "Partly cloudy",
  high = 17,
  low = 9,
  feelsLike = 12,
  outlook = "Showers from 4 pm, clearing by 7 pm. A dry, bright weekend.",
  unit = "c",
  onUnitChange,
  hours = HOURS,
  days = DAYS,
  air = 32,
  airNote = "Clean air. Fine for a long run by the river.",
  wind = 18,
  gusts = 31,
  windFrom = 315,
  uv = 3,
  onMenu,
}: WeatherTodayProps) {
  const t = (c: number) => Math.round(unit === "f" ? (c * 9) / 5 + 32 : c)
  const lo = Math.min(...days.map((d) => d.low))
  const hi = Math.max(...days.map((d) => d.high))
  const range = hi - lo || 1
  const airWord = air <= 50 ? "Good" : air <= 100 ? "Moderate" : air <= 150 ? "Poor for some" : "Unhealthy"
  const uvWord = uv <= 2 ? "Low" : uv <= 5 ? "Moderate" : uv <= 7 ? "High" : "Very high"
  const rain = hours.find((h) => (h.rain ?? 0) >= 0.5)
  // The dial's arrow points the way the wind blows: away from where it comes from.
  const toward = ((windFrom + 180) * Math.PI) / 180
  const tip = { x: 32 + Math.sin(toward) * 17, y: 32 - Math.cos(toward) * 17 }
  const tail = { x: 32 - Math.sin(toward) * 17, y: 32 + Math.cos(toward) * 17 }
  const side = (s: number) => ({ x: tip.x - Math.sin(toward + s) * 8, y: tip.y + Math.cos(toward + s) * 8 })
  const l = side(0.5)
  const r = side(-0.5)

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-2 px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Places" onPress={onMenu} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="menu" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1">
          <View className="flex-row items-center gap-1">
            <Icon name="pin" className="size-4 text-primary" />
            <Text accessibilityRole="header" numberOfLines={1} className="text-[17px] font-bold text-foreground">{place}</Text>
          </View>
          <Text className="text-xs text-muted-foreground">{date}</Text>
        </View>
        <View accessibilityRole="radiogroup" className="flex-row rounded-full border border-border p-0.5">
          {(["c", "f"] as const).map((u) => (
            <Pressable key={u} accessibilityRole="radio" accessibilityLabel={u === "c" ? "Celsius" : "Fahrenheit"} accessibilityState={{ checked: unit === u }} onPress={() => onUnitChange?.(u)} className={unit === u ? "size-11 items-center justify-center rounded-full bg-foreground" : "size-11 items-center justify-center rounded-full active:bg-muted"}>
              <Text className={unit === u ? "text-sm font-bold text-background" : "text-sm font-semibold text-muted-foreground"}>{u === "c" ? "°C" : "°F"}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8">
        <View className="mt-2 flex-row items-center">
          <Text accessibilityLabel={`${t(temp)} degrees, ${condition}`} className="flex-1 text-[120px] font-bold leading-[120px] tracking-tighter text-foreground">{`${t(temp)}°`}</Text>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <SkyDrawing sky={sky} className="h-[118px] w-[142px]" />
          </View>
        </View>
        <Text className="text-[22px] font-bold leading-7 text-foreground">{condition}</Text>
        <View className="mt-1.5 flex-row items-center gap-3">
          <Text className="text-[15px] font-medium text-foreground">{`H ${t(high)}°`}</Text>
          <View className="size-1 rounded-full bg-border" />
          <Text className="text-[15px] font-medium text-foreground">{`L ${t(low)}°`}</Text>
          <View className="size-1 rounded-full bg-border" />
          <Text className="text-[15px] text-muted-foreground">{`Feels like ${t(feelsLike)}°`}</Text>
        </View>

        <View className="mt-5 rounded-3xl border border-border bg-card pb-4 pt-4">
          <View className="flex-row items-baseline justify-between px-4">
            <Text accessibilityRole="header" className="text-[15px] font-bold text-card-foreground">Hourly</Text>
            {rain ? <Text className="text-[13px] text-muted-foreground">{`Rain likely at ${rain.time}`}</Text> : null}
          </View>
          <Text className="mt-1 px-4 text-[13px] leading-[18px] text-muted-foreground">{outlook}</Text>
          <ScrollView horizontal className="mt-3" contentContainerClassName="gap-1 px-2.5">
            {hours.map((h, i) => (
              <View key={h.time} accessibilityLabel={`${h.time}, ${t(h.temp)} degrees, ${NAMES[h.sky]}${(h.rain ?? 0) >= 0.2 ? `, ${pct(h.rain!)} chance of rain` : ""}`} className={i === 0 ? "w-[60px] items-center rounded-full border border-border bg-background py-3" : "w-[60px] items-center rounded-full border border-card py-3"}>
                <Text className={i === 0 ? "text-xs font-bold text-foreground" : "text-xs font-medium text-muted-foreground"}>{h.time}</Text>
                <View className="my-2.5">
                  <SkyDrawing sky={h.sky} className="h-7 w-[34px]" />
                </View>
                <Text className={i === 0 ? "text-[17px] font-bold text-foreground" : "text-[17px] font-bold text-card-foreground"}>{`${t(h.temp)}°`}</Text>
                <Text className={i === 0 ? "mt-0.5 text-[11px] font-semibold text-foreground" : "mt-0.5 text-[11px] font-semibold text-card-foreground"}>{(h.rain ?? 0) >= 0.2 ? pct(h.rain!) : " "}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        <View className="mt-3 rounded-3xl border border-border bg-card px-4 pb-2 pt-4">
          <View className="flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-[15px] font-bold text-card-foreground">Next 7 days</Text>
            <Text className="text-[13px] text-muted-foreground">{`${t(lo)}° to ${t(hi)}°`}</Text>
          </View>
          {days.map((d, i) => (
            <View key={d.id} accessibilityLabel={`${d.name}, ${NAMES[d.sky]}, low ${t(d.low)}, high ${t(d.high)}${(d.rain ?? 0) >= 0.2 ? `, ${pct(d.rain!)} chance of rain` : ""}`} className={i ? "h-[52px] flex-row items-center gap-2 border-t border-border" : "mt-2 h-[52px] flex-row items-center gap-2"}>
              <Text className={i === 0 ? "w-[52px] text-[15px] font-bold text-card-foreground" : "w-[52px] text-[15px] font-medium text-card-foreground"}>{d.name}</Text>
              <SkyDrawing sky={d.sky} className="h-7 w-[34px]" />
              <Text className="w-8 text-xs font-semibold text-card-foreground">{(d.rain ?? 0) >= 0.2 ? pct(d.rain!) : ""}</Text>
              <Text className="w-8 text-right text-[15px] text-muted-foreground">{`${t(d.low)}°`}</Text>
              <View className="mx-1 h-2 flex-1 rounded-full bg-border">
                <View className="absolute h-2 rounded-full bg-foreground" style={{ left: `${((d.low - lo) / range) * 100}%`, width: `${((d.high - d.low) / range) * 100}%` }} />
                {i === 0 ? <View className="absolute -top-[3px] -ml-[7px] size-3.5 rounded-full border-2 border-card bg-primary" style={{ left: `${((temp - lo) / range) * 100}%` }} /> : null}
              </View>
              <Text className="w-8 text-[15px] font-semibold text-card-foreground">{`${t(d.high)}°`}</Text>
            </View>
          ))}
        </View>

        <View className="mt-3 rounded-3xl border border-border bg-card p-4">
          <View className="flex-row items-center gap-1.5">
            <Icon name="globe" className="size-4 text-muted-foreground" />
            <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">Air quality</Text>
          </View>
          <View className="mt-1 flex-row items-baseline gap-2">
            <Text className="text-[40px] font-bold leading-[46px] tracking-tighter text-card-foreground">{air}</Text>
            <Text className="text-[17px] font-semibold text-card-foreground">{airWord}</Text>
          </View>
          <View accessibilityLabel={`Air quality index ${air} of 250, ${airWord}`} className="mt-2 flex-row gap-1">
            {[50, 100, 150, 200, 250].map((top, k) => (
              <View key={top} className={air > top - 50 ? "h-2 flex-1 rounded-full bg-foreground" : "h-2 flex-1 rounded-full bg-border"} style={{ opacity: air > top - 50 ? 1 - k * 0.15 : 1 }} />
            ))}
            <View className="absolute -top-[3px] -ml-[7px] size-3.5 rounded-full border-2 border-card bg-primary" style={{ left: `${Math.min(air / 250, 1) * 100}%` }} />
          </View>
          <Text className="mt-3 text-[13px] leading-[18px] text-muted-foreground">{airNote}</Text>
        </View>

        <View className="mt-3 flex-row gap-3">
          <View className="flex-1 rounded-3xl border border-border bg-card p-4">
            <View className="flex-row items-center gap-1.5">
              <Icon name="compass" className="size-4 text-muted-foreground" />
              <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">Wind</Text>
            </View>
            <View className="mt-2 flex-row items-center gap-3">
              <View accessibilityLabel={`From the ${COMPASS[Math.round(windFrom / 45) % 8]}`} className="size-16">
                <Svg viewBox="0 0 64 64" fill="none" className="size-16">
                  <Circle cx={32} cy={32} r={28} strokeWidth={1.5} className="stroke-border" />
                  {[0, 90, 180, 270].map((a) => {
                    const q = (a * Math.PI) / 180
                    return <Path key={a} d={`M${32 + Math.sin(q) * 24} ${32 - Math.cos(q) * 24}L${32 + Math.sin(q) * 28} ${32 - Math.cos(q) * 28}`} strokeWidth={2} strokeLinecap="round" className="stroke-muted-foreground" />
                  })}
                  <Path d={`M${tail.x.toFixed(1)} ${tail.y.toFixed(1)}L${tip.x.toFixed(1)} ${tip.y.toFixed(1)}`} strokeWidth={3} strokeLinecap="round" className="stroke-foreground" />
                  <Path d={`M${l.x.toFixed(1)} ${l.y.toFixed(1)}L${tip.x.toFixed(1)} ${tip.y.toFixed(1)}L${r.x.toFixed(1)} ${r.y.toFixed(1)}`} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="stroke-foreground" />
                  <Circle cx={tail.x} cy={tail.y} r={3.5} className="fill-primary" />
                </Svg>
              </View>
              <View className="flex-1">
                <Text className="text-[28px] font-bold leading-8 tracking-tight text-card-foreground">{wind}</Text>
                <Text className="text-xs text-muted-foreground">km/h</Text>
              </View>
            </View>
            <Text className="mt-2 text-[13px] leading-[18px] text-muted-foreground">{`Gusts ${gusts}, from the ${COMPASS[Math.round(windFrom / 45) % 8]}`}</Text>
          </View>

          <View className="flex-1 rounded-3xl border border-border bg-card p-4">
            <View className="flex-row items-center gap-1.5">
              <SkyDrawing sky="sun" className="h-4 w-5" />
              <Text className="text-xs font-semibold uppercase tracking-[1.2px] text-muted-foreground">UV index</Text>
            </View>
            <Text className="mt-2 text-[44px] font-bold leading-[52px] tracking-tighter text-card-foreground">{uv}</Text>
            <Text className="text-[15px] font-semibold text-card-foreground">{uvWord}</Text>
            <View accessibilityLabel={`UV index ${uv} of 11, ${uvWord}`} className="mt-3 h-6 justify-center">
              <Svg viewBox="0 0 110 12" preserveAspectRatio="none" className="h-3 w-full">
                {Array.from({ length: 11 }, (_, k) => (
                  <Rect key={k} x={k * 10} y={k < uv ? 0 : 3} width={7} height={k < uv ? 12 : 6} rx={2} className={k < uv ? "fill-primary" : "fill-border"} />
                ))}
              </Svg>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
