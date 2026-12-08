// designlang mobile: Event tickets.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the code, the sound rings and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Rect, Svg } from "./lib/icons"

export type EventTicket = {
  id: string
  /** Who is playing, set big on the ticket: "The Hollow Pines". */
  event: string
  /** A line under it, such as the tour's name. */
  subtitle?: string
  /** Long, for the open ticket: "Sat 14 March". */
  date: string
  /** Short, for the date block on the small cards. */
  day: string
  month: string
  /** When the doors open and the show starts. */
  doors: string
  start: string
  venue: string
  city: string
  /** The kind of ticket, such as "Seated" or "Standing". */
  kind: string
  gate: string
  section: string
  row: string
  seat: string
  holder: string
  /** The ticket's number. The drawn code is made from it, the same way every time. */
  reference: string
}

export type EventTicketsProps = {
  title?: string
  /** The open one is drawn as the ticket; the rest sit below it as small cards. */
  tickets?: EventTicket[]
  ticket?: string
  onTicketChange?: (id: string) => void
  /** Show the open ticket as already in the wallet. */
  inWallet?: boolean
  onAddToWallet?: () => void
  onBack?: () => void
  onMore?: () => void
}

const TICKETS: EventTicket[] = [
  { id: "hp", event: "The Hollow Pines", subtitle: "Low Tide Tour", date: "Sat 14 March", day: "14", month: "Mar", doors: "19:00", start: "20:30", venue: "Larkfield Hall", city: "Leeds", kind: "Seated", gate: "C", section: "112", row: "K", seat: "18", holder: "Mira Castellan", reference: "HP-4471-0918" },
  { id: "ov", event: "Orla Vane", subtitle: "Night Swimming", date: "Fri 3 April", day: "03", month: "Apr", doors: "18:30", start: "20:00", venue: "The Ropeworks", city: "Bristol", kind: "Standing", gate: "A", section: "Floor", row: "", seat: "", holder: "Mira Castellan", reference: "OV-2210-5536" },
  { id: "kt", event: "Kestrel Trio", subtitle: "Spring sessions", date: "Sun 26 April", day: "26", month: "Apr", doors: "17:00", start: "18:00", venue: "St Anne's Chapel", city: "York", kind: "Seated", gate: "Main", section: "Nave", row: "C", seat: "4", holder: "Mira Castellan", reference: "KT-0093-7712" },
]

// A drawing of a square code, 25 cells a side: the three corner squares are fixed, the rest is decided by the text.
const N = 25
function cells(text: string) {
  let seed = 7
  for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) % 2147483647
  const out: [number, number][] = []
  const finder = (x: number, y: number) => {
    for (const [ox, oy] of [[0, 0], [N - 7, 0], [0, N - 7]]) {
      const dx = x - ox
      const dy = y - oy
      if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
        if (dx < 0 || dy < 0 || dx > 6 || dy > 6) return 0
        const edge = dx === 0 || dy === 0 || dx === 6 || dy === 6
        const core = dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4
        return edge || core ? 1 : 0
      }
    }
    return -1
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const f = finder(x, y)
      if (f === 1) out.push([x, y])
      else if (f === -1) {
        if (y === 6 || x === 6) {
          if ((x + y) % 2 === 0) out.push([x, y])
          continue
        }
        seed = (seed * 48271) % 2147483647
        if (seed % 100 < 47) out.push([x, y])
      }
    }
  }
  return out
}

function Cell({ label, value, last = false, wide = false }: { label: string; value: string; last?: boolean; wide?: boolean }) {
  return (
    <View className={`${wide ? "flex-[1.4]" : "flex-1"} ${last ? "px-3 py-2.5" : "border-r border-border px-3 py-2.5"}`}>
      <Text numberOfLines={1} className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">{label}</Text>
      <Text numberOfLines={1} className="mt-0.5 text-[22px] font-bold leading-7 tracking-tight text-foreground">{value || "-"}</Text>
    </View>
  )
}

export function EventTickets({ title = "Tickets", tickets = TICKETS, ticket, onTicketChange, inWallet = false, onAddToWallet, onBack, onMore }: EventTicketsProps) {
  const open = tickets.find((t) => t.id === ticket) ?? tickets[0]
  const rest = tickets.filter((t) => t !== open)
  const code = React.useMemo(() => (open ? cells(open.reference) : []), [open?.reference])
  if (!open) return <View className="flex-1 bg-background" />

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text accessibilityRole="header" className="flex-1 text-center text-[17px] font-semibold text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="More" onPress={onMore} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="more" strokeWidth={2.5} className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
        <View className="rounded-3xl border border-border bg-card shadow-xl">
          <View className="overflow-hidden rounded-t-3xl px-5 pb-4 pt-5">
            {/* Sound rings in the corner, for decoration. */}
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="absolute right-0 top-0">
              <Svg viewBox="0 0 132 132" fill="none" className="size-[132px]">
                {[30, 50, 70, 90, 110].map((r) => (
                  <Circle key={r} cx={132} cy={0} r={r} strokeWidth={1.5} className="stroke-border" />
                ))}
                <Circle cx={132} cy={0} r={14} className="fill-primary" />
              </Svg>
            </View>
            <View className="flex-row items-center gap-2">
              <View className="rounded-full bg-primary px-2.5 py-1">
                <Text className="text-[11px] font-bold uppercase tracking-[1px] text-primary-foreground">Admit one</Text>
              </View>
              <Text className="text-[13px] font-medium text-muted-foreground">{open.kind}</Text>
            </View>
            <Text accessibilityRole="header" className="mt-4 text-[38px] font-bold leading-[40px] tracking-tighter text-card-foreground">{open.event}</Text>
            {open.subtitle ? <Text className="mt-1.5 text-[15px] font-medium text-muted-foreground">{open.subtitle}</Text> : null}

            <View className="mt-4 flex-row gap-4">
              <View className="flex-1">
                <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">Date</Text>
                <Text className="mt-0.5 text-[15px] font-semibold text-card-foreground">{open.date}</Text>
              </View>
              <View>
                <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">Doors</Text>
                <Text className="mt-0.5 text-[15px] font-semibold text-card-foreground">{open.doors}</Text>
              </View>
              <View>
                <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">Show</Text>
                <Text className="mt-0.5 text-[15px] font-semibold text-card-foreground">{open.start}</Text>
              </View>
            </View>
            <View className="mt-3 flex-row items-center gap-1.5">
              <Icon name="pin" className="size-4 text-foreground" />
              <Text numberOfLines={1} className="flex-1 text-[15px] font-medium text-card-foreground">{open.venue}, {open.city}</Text>
            </View>

            <View className="mt-4 flex-row rounded-2xl border border-border bg-background">
              <Cell label="Gate" value={open.gate} />
              <Cell label="Section" value={open.section} wide />
              <Cell label="Row" value={open.row} />
              <Cell label="Seat" value={open.seat} last />
            </View>
          </View>

          {/* The tear line: a notch cut from each edge and a row of holes between. */}
          <View className="flex-row items-center" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View className="-ml-3.5 size-7 rounded-full bg-background" />
            <View className="mx-2 flex-1 flex-row justify-between">
              {Array.from({ length: 18 }, (_, i) => (
                <View key={i} className="size-1.5 rounded-full bg-border" />
              ))}
            </View>
            <View className="-mr-3.5 size-7 rounded-full bg-background" />
          </View>

          <View className="flex-row items-center gap-4 px-5 pb-5 pt-3">
            <View accessibilityRole="image" accessibilityLabel={`Entry code for ticket ${open.reference}`} className="rounded-2xl border border-border bg-background p-2.5">
              <Svg viewBox={`0 0 ${N} ${N}`} className="size-[112px]">
                {code.map(([x, y]) => (
                  <Rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} className="fill-foreground" />
                ))}
              </Svg>
            </View>
            <View className="flex-1">
              <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">Ticket holder</Text>
              <Text numberOfLines={1} className="mt-0.5 text-[15px] font-semibold text-card-foreground">{open.holder}</Text>
              <Text className="mt-3 text-[10px] font-semibold uppercase tracking-[1px] text-muted-foreground">Ticket number</Text>
              <Text numberOfLines={1} className="mt-0.5 text-[13px] font-semibold tracking-[1px] text-card-foreground">{open.reference}</Text>
              <Text className="mt-3 text-xs leading-4 text-muted-foreground">Show this code at gate {open.gate}. Brightness up helps.</Text>
            </View>
          </View>
        </View>

        <Pressable accessibilityRole="button" accessibilityState={{ disabled: inWallet }} disabled={inWallet} onPress={onAddToWallet} className="mt-4 h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-foreground active:opacity-80 disabled:opacity-60">
          <Icon name={inWallet ? "check" : "wallet"} strokeWidth={2} className="size-5 text-background" />
          <Text className="text-base font-semibold text-background">{inWallet ? "In your wallet" : "Add to wallet"}</Text>
        </Pressable>

        {rest.length ? (
          <>
            <View className="mt-7 flex-row items-baseline justify-between">
              <Text accessibilityRole="header" className="text-lg font-bold text-foreground">Coming up</Text>
              <Text className="text-[13px] text-muted-foreground">{rest.length} more</Text>
            </View>
            <View className="mt-2 gap-2.5">
              {rest.map((t) => (
                <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${t.event}, ${t.date}, ${t.venue}`} onPress={() => onTicketChange?.(t.id)} className="flex-row items-center gap-3.5 rounded-3xl border border-border bg-card p-3 active:bg-muted">
                  <View className="h-14 w-14 items-center justify-center rounded-2xl border border-border bg-background">
                    <Text className="text-[22px] font-bold leading-6 text-foreground">{t.day}</Text>
                    <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">{t.month}</Text>
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-base font-semibold text-card-foreground">{t.event}</Text>
                    <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{t.venue}, {t.city}  ·  {t.kind}</Text>
                  </View>
                  <Icon name="chevron-right" className="size-5 text-muted-foreground" />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  )
}
