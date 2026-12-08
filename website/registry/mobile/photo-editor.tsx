// designlang mobile: Photo editor.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the tool icons and the drawn stand-in photograph.

import * as React from "react"
import { Image, Pressable, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type PhotoToolId = "light" | "contrast" | "warmth" | "grain" | "crop"

export type PhotoTool = {
  id: PhotoToolId
  label: string
  min: number
  max: number
  /** Put after the value, such as "°". */
  unit?: string
}

export type PhotoEditorProps = {
  /** The address of the photograph. With none, a drawn stand-in is shown. */
  image?: string
  /** What the photograph shows, for screen readers. */
  imageLabel?: string
  /** A line under the picture, such as its name and size. */
  caption?: string
  tools?: PhotoTool[]
  tool?: PhotoToolId
  onToolChange?: (id: PhotoToolId) => void
  /** Each tool's value. A tool left out is at 0. */
  values?: Partial<Record<PhotoToolId, number>>
  onValueChange?: (id: PhotoToolId, value: number) => void
  /** How far the minus and plus buttons move the value. */
  step?: number
  /** Show the photograph as it was, with no changes. */
  showOriginal?: boolean
  onShowOriginalChange?: (original: boolean) => void
  onCancel?: () => void
  onSave?: () => void
}

const TOOLS: PhotoTool[] = [
  { id: "light", label: "Light", min: -100, max: 100 },
  { id: "contrast", label: "Contrast", min: -100, max: 100 },
  { id: "warmth", label: "Warmth", min: -100, max: 100 },
  { id: "grain", label: "Grain", min: 0, max: 100 },
  { id: "crop", label: "Straighten", min: -45, max: 45, unit: "°" },
]

const STROKE = { stroke: "currentColor", fill: "none", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const

// The five tools' marks: there are no such icons in the shared set.
function ToolIcon({ id, className }: { id: PhotoToolId; className: string }) {
  return (
    <Svg viewBox="0 0 24 24" fill="none" className={className} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {id === "light" ? (
        <>
          <Circle cx="12" cy="12" r="4" {...STROKE} />
          {["M12 2.5v2", "M12 19.5v2", "M2.5 12h2", "M19.5 12h2", "M5.3 5.3l1.4 1.4", "M17.3 17.3l1.4 1.4", "M5.3 18.7l1.4-1.4", "M17.3 6.7l1.4-1.4"].map((d) => <Path key={d} d={d} {...STROKE} />)}
        </>
      ) : id === "contrast" ? (
        <>
          <Circle cx="12" cy="12" r="8.5" {...STROKE} />
          <Path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />
        </>
      ) : id === "warmth" ? (
        <>
          <Path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" {...STROKE} />
          <Path d="M12 9v7.5" {...STROKE} />
          <Circle cx="12" cy="17.5" r="1.6" fill="currentColor" stroke="none" />
        </>
      ) : id === "grain" ? (
        <>
          {[[6, 6], [12, 5], [18, 7], [8, 11], [15, 12], [5, 16], [11, 17], [18, 17], [13, 21], [7, 21]].map(([cx, cy]) => (
            <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.4" fill="currentColor" stroke="none" />
          ))}
        </>
      ) : (
        <>
          <Path d="M6.5 2.5v15h15" {...STROKE} />
          <Path d="M2.5 6.5h15v15" {...STROKE} />
        </>
      )}
    </Svg>
  )
}

// The stand-in photograph: a boat on still water, in the theme's colours.
function DrawnPhoto() {
  return (
    <Svg viewBox="0 0 340 330" preserveAspectRatio="xMidYMid slice" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect width="340" height="330" className="fill-muted" />
      <Circle cx="250" cy="90" r="40" className="fill-primary" opacity="0.7" />
      <Path d="M0 190h340v140H0z" className="fill-secondary" />
      <Path d="M120 210h110l-18 22h-76z" className="fill-primary" />
      <Path d="M168 210v-70l38 66z" className="fill-card" />
      <Path d="M40 260h70M190 270h100M80 300h60" strokeWidth="3" strokeLinecap="round" className="stroke-background" opacity="0.7" />
    </Svg>
  )
}

const signed = (v: number, unit = "") => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}${unit}`

export function PhotoEditor({
  image,
  imageLabel = "The photograph being edited",
  caption = "IMG_4821 · 4032 × 3024",
  tools = TOOLS,
  tool = "light",
  onToolChange,
  values = { light: 24, contrast: 12, warmth: -8 },
  onValueChange,
  step = 5,
  showOriginal = false,
  onShowOriginalChange,
  onCancel,
  onSave,
}: PhotoEditorProps) {
  const active = tools.find((t) => t.id === tool) ?? tools[0]
  const value = values[active.id] ?? 0
  const set = (v: number) => onValueChange?.(active.id, Math.min(active.max, Math.max(active.min, Math.round(v))))
  const edits = tools.filter((t) => (values[t.id] ?? 0) !== 0).length

  // The ruler shows 60 units around the value, with a tick every 2 and a number every 10.
  const span = active.max - active.min > 100 ? 60 : 30
  const lo = value - span / 2
  const every = span === 60 ? 2 : 1
  const major = span === 60 ? 10 : 5
  const ticks: number[] = []
  for (let t = Math.ceil(lo / every) * every; t <= value + span / 2; t += every) if (t >= active.min && t <= active.max) ticks.push(t)
  const where = (t: number) => `${((t - lo) / span) * 100}%`
  // Seven places on the ruler to press, each moving the value to the point under it.
  const zones = [-3, -2, -1, 0, 1, 2, 3].map((k) => Math.round(value + (k * span) / 7))

  // The light setting shows on the preview as a wash over the picture.
  const light = showOriginal ? 0 : values.light ?? 0

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-2 py-1">
        <Pressable accessibilityRole="button" onPress={onCancel} className="min-h-11 min-w-11 justify-center rounded-full px-3 active:bg-muted">
          <Text className="text-[16px] text-foreground">Cancel</Text>
        </Pressable>
        <View className="flex-1 items-center">
          <Text accessibilityRole="header" className="text-[16px] font-semibold text-foreground">Adjust</Text>
          <Text className="text-xs text-muted-foreground">{edits ? `${edits} change${edits === 1 ? "" : "s"}` : "No changes"}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onSave} className="mr-2 h-11 min-w-11 items-center justify-center rounded-full bg-primary px-5 active:opacity-80">
          <Text className="text-[15px] font-bold text-primary-foreground">Save</Text>
        </Pressable>
      </View>

      <View className="flex-1 px-4 pt-2">
        <View className="flex-1 overflow-hidden rounded-3xl bg-muted">
          {image ? (
            <Image source={{ uri: image }} accessibilityLabel={showOriginal ? `${imageLabel}, original` : `${imageLabel}, with your changes`} className="h-full w-full" />
          ) : (
            <View accessibilityRole="image" accessibilityLabel={imageLabel} className="absolute inset-0">
              <DrawnPhoto />
            </View>
          )}
          {light !== 0 ? <View className={light > 0 ? "absolute inset-0 bg-background" : "absolute inset-0 bg-foreground"} style={{ opacity: Math.abs(light) / 320 }} /> : null}
          {active.id === "crop" && !showOriginal ? (
            <View className="absolute inset-0" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {[1, 2].map((n) => (
                <View key={`v${n}`} className="absolute bottom-0 top-0 w-px bg-background opacity-60" style={{ left: `${(n * 100) / 3}%` }} />
              ))}
              {[1, 2].map((n) => (
                <View key={`h${n}`} className="absolute left-0 right-0 h-px bg-background opacity-60" style={{ top: `${(n * 100) / 3}%` }} />
              ))}
            </View>
          ) : null}
          <View className="absolute bottom-3 left-3 flex-row rounded-full bg-card p-1" accessibilityRole="radiogroup" accessibilityLabel="Compare">
            {[
              { label: "Before", on: showOriginal },
              { label: "After", on: !showOriginal },
            ].map((o) => (
              <Pressable key={o.label} accessibilityRole="radio" accessibilityState={{ checked: o.on }} onPress={() => onShowOriginalChange?.(o.label === "Before")} className={o.on ? "h-11 min-w-11 justify-center rounded-full bg-primary px-4" : "h-11 min-w-11 justify-center rounded-full px-4 active:bg-muted"}>
                <Text className={o.on ? "text-[13px] font-bold text-primary-foreground" : "text-[13px] font-semibold text-card-foreground"}>{o.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text numberOfLines={1} className="mt-2 text-center text-xs text-muted-foreground">{caption}</Text>
      </View>

      <View accessibilityRole="tablist" className="mt-3 flex-row justify-between px-4">
        {tools.map((t) => {
          const on = t.id === active.id
          const changed = (values[t.id] ?? 0) !== 0
          return (
            <Pressable key={t.id} accessibilityRole="tab" accessibilityLabel={`${t.label}${changed ? `, ${signed(values[t.id] ?? 0, t.unit)}` : ""}`} accessibilityState={{ selected: on }} onPress={() => onToolChange?.(t.id)} className="min-h-11 w-16 items-center gap-1.5 active:opacity-70">
              <View className={on ? "size-14 items-center justify-center rounded-full bg-primary" : "size-14 items-center justify-center rounded-full border border-border bg-card"}>
                <ToolIcon id={t.id} className={on ? "size-6 text-primary-foreground" : "size-6 text-foreground"} />
              </View>
              <Text numberOfLines={1} className={on ? "text-[11px] font-bold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{t.label}</Text>
              <View className={changed ? "size-1 rounded-full bg-foreground" : "size-1 rounded-full bg-background"} />
            </Pressable>
          )
        })}
      </View>

      <View className="mx-4 mb-3 mt-2 rounded-3xl border border-border bg-card px-3 pb-3 pt-2">
        <View className="flex-row items-center">
          <Pressable accessibilityRole="button" accessibilityLabel={`Less ${active.label.toLowerCase()}`} accessibilityState={{ disabled: value <= active.min }} disabled={value <= active.min} onPress={() => set(value - step)} className="size-12 items-center justify-center rounded-full border border-border bg-muted active:opacity-70 disabled:opacity-60">
            <Icon name="minus" strokeWidth={2} className="size-5 text-foreground" />
          </Pressable>
          <View className="flex-1 items-center">
            <Text className="text-[11px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{active.label}</Text>
            <Text accessibilityLiveRegion="polite" className="text-[44px] font-bold leading-[48px] tracking-tighter text-card-foreground">{signed(value, active.unit)}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`More ${active.label.toLowerCase()}`} accessibilityState={{ disabled: value >= active.max }} disabled={value >= active.max} onPress={() => set(value + step)} className="size-12 items-center justify-center rounded-full border border-border bg-muted active:opacity-70 disabled:opacity-60">
            <Icon name="plus" strokeWidth={2} className="size-5 text-foreground" />
          </Pressable>
        </View>

        <View accessibilityRole="adjustable" accessibilityLabel={active.label} accessibilityValue={{ min: active.min, max: active.max, now: value, text: signed(value, active.unit) }} className="mt-2 h-[60px]">
          <View className="absolute left-0 right-0 top-0 h-9" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {ticks.map((t) => {
              const big = t % major === 0
              return <View key={t} className={t === 0 ? "absolute top-1 h-7 w-0.5 rounded-full bg-foreground" : big ? "absolute top-2 h-5 w-px bg-foreground" : "absolute top-3.5 h-2.5 w-px bg-muted-foreground"} style={{ left: where(t) }} />
            })}
            <View className="absolute top-0 h-9 w-[3px] rounded-full bg-primary" style={{ left: "50%", marginLeft: -1 }} />
          </View>
          <View className="absolute bottom-0 left-0 right-0 h-5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {ticks.filter((t) => t % major === 0).map((t) => (
              <Text key={t} className={t === 0 ? "absolute w-10 text-center text-[10px] font-bold text-card-foreground" : "absolute w-10 text-center text-[10px] text-muted-foreground"} style={{ left: where(t), marginLeft: -20 }}>{signed(t)}</Text>
            ))}
          </View>
          <View className="absolute inset-0 flex-row">
            {zones.map((z, i) => (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Set ${active.label.toLowerCase()} to ${signed(Math.min(active.max, Math.max(active.min, z)), active.unit)}`} onPress={() => set(z)} className="min-h-11 flex-1 active:opacity-70" />
            ))}
          </View>
        </View>
      </View>
    </View>
  )
}
