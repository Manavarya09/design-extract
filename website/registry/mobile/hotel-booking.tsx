// designlang mobile: Hotel booking.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn stand-in photograph.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type HotelDay = {
  id: string
  /** Short weekday, such as "Thu". */
  weekday: string
  /** Day of the month. */
  date: number
  /** The lowest price that night, shown under the date. */
  price?: number
  /** Sold out: shown struck through and cannot be picked. */
  full?: boolean
}

export type HotelRoom = {
  id: string
  name: string
  /** Bed and size, such as "King bed · 32 m²". */
  detail: string
  perks?: string[]
  /** Price for one night. */
  price: number
  /** Up to how many guests the room sleeps. */
  sleeps: number
  /** A short line under the price, such as "2 left at this price". */
  note?: string
}

export type HotelBookingProps = {
  name?: string
  area?: string
  rating?: number
  reviewCount?: number
  /** A word for the rating, such as "Superb". */
  ratingWord?: string
  /** The address of the photograph. With none, a drawn stand-in is shown. */
  image?: string
  /** What the photograph shows, for screen readers. */
  imageLabel?: string
  /** How many photographs there are, shown as a count over the picture. */
  photoCount?: number
  /** The month the week row is in, such as "March 2027". */
  month?: string
  days?: HotelDay[]
  defaultCheckIn?: string
  defaultCheckOut?: string
  checkInTime?: string
  checkOutTime?: string
  onDatesChange?: (checkIn: string, checkOut: string | null) => void
  defaultGuests?: number
  maxGuests?: number
  onGuestsChange?: (guests: number) => void
  rooms?: HotelRoom[]
  defaultRoom?: string
  onRoomChange?: (id: string) => void
  /** Put before every price. */
  currency?: string
  /** Taxes and fees for the whole stay, added to the total. */
  fees?: number
  /** Show the reservation as made. */
  reserved?: boolean
  onReserve?: (booking: { checkIn: string; checkOut: string; guests: number; room: string; total: number }) => void
  defaultSaved?: boolean
  onSavedChange?: (saved: boolean) => void
  onBack?: () => void
  onShare?: () => void
  onPhotos?: () => void
  onReviews?: () => void
}

const DAYS: HotelDay[] = [
  { id: "mon-9", weekday: "Mon", date: 9, price: 148 },
  { id: "tue-10", weekday: "Tue", date: 10, full: true },
  { id: "wed-11", weekday: "Wed", date: 11, price: 162 },
  { id: "thu-12", weekday: "Thu", date: 12, price: 184 },
  { id: "fri-13", weekday: "Fri", date: 13, price: 226 },
  { id: "sat-14", weekday: "Sat", date: 14, price: 240 },
  { id: "sun-15", weekday: "Sun", date: 15, price: 172 },
]

const ROOMS: HotelRoom[] = [
  { id: "harbour", name: "Harbour room", detail: "Queen bed · 24 m²", perks: ["Sea view", "Rain shower"], price: 184, sleeps: 2, note: "Free cancellation to 10 Mar" },
  { id: "terrace", name: "Terrace suite", detail: "King bed · 38 m²", perks: ["Private terrace", "Breakfast"], price: 246, sleeps: 3, note: "2 left at this price" },
  { id: "loft", name: "Garden loft", detail: "Two doubles · 46 m²", perks: ["Kitchenette", "Garden"], price: 298, sleeps: 4 },
]

// The stand-in photograph: white houses above a bay, in the theme's colours.
function DrawnPhoto() {
  return (
    <Svg viewBox="0 0 390 320" preserveAspectRatio="xMidYMid slice" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect width="390" height="320" className="fill-muted" />
      <Circle cx="300" cy="78" r="34" className="fill-primary" />
      <Path d="M0 170c60-40 120-56 190-40s130 10 200-20v210H0z" className="fill-secondary" />
      <Rect x="40" y="132" width="58" height="62" rx="4" className="fill-card" />
      <Rect x="104" y="112" width="70" height="82" rx="4" className="fill-card" />
      <Rect x="182" y="140" width="52" height="54" rx="4" className="fill-card" />
      <Path d="M100 112l37-24 37 24z" className="fill-card" />
      {[54, 76, 118, 146, 194, 214].map((x) => (
        <Rect key={x} x={x} y="150" width="12" height="16" rx="6" className="fill-foreground" opacity="0.5" />
      ))}
      <Path d="M0 210h390v110H0z" className="fill-primary" opacity="0.35" />
      <Path d="M20 236h60M120 252h90M250 232h70M60 280h80M220 290h120" strokeWidth="3" strokeLinecap="round" className="stroke-background" opacity="0.6" />
    </Svg>
  )
}

export function HotelBooking({
  name = "Casa Alba",
  area = "Old harbour, Cassis",
  rating = 4.8,
  reviewCount = 612,
  ratingWord = "Superb",
  image,
  imageLabel = "The hotel above the harbour",
  photoCount = 24,
  month = "March 2027",
  days = DAYS,
  defaultCheckIn = "thu-12",
  defaultCheckOut = "sun-15",
  checkInTime = "from 15:00",
  checkOutTime = "by 11:00",
  onDatesChange,
  defaultGuests = 2,
  maxGuests = 4,
  onGuestsChange,
  rooms = ROOMS,
  defaultRoom = "terrace",
  onRoomChange,
  currency = "€",
  fees = 46,
  reserved = false,
  onReserve,
  defaultSaved = false,
  onSavedChange,
  onBack,
  onShare,
  onPhotos,
  onReviews,
}: HotelBookingProps) {
  const [checkIn, setCheckIn] = React.useState(defaultCheckIn)
  const [checkOut, setCheckOut] = React.useState<string | null>(defaultCheckOut)
  const [guests, setGuests] = React.useState(defaultGuests)
  const [roomId, setRoomId] = React.useState(defaultRoom)
  const [saved, setSaved] = React.useState(defaultSaved)

  const at = (id: string | null) => days.findIndex((d) => d.id === id)
  const from = at(checkIn)
  const to = at(checkOut)
  const nights = from >= 0 && to > from ? to - from : 0
  const room = rooms.find((r) => r.id === roomId) ?? rooms[0]
  const total = room ? room.price * nights + (nights ? fees : 0) : 0
  const money = (n: number) => `${currency}${n.toLocaleString("en-GB")}`
  const dayName = (id: string | null) => {
    const d = days.find((x) => x.id === id)
    return d ? `${d.weekday} ${d.date} ${month.split(" ")[0].slice(0, 3)}` : "Pick a day"
  }

  const pick = (i: number) => {
    const d = days[i]
    if (d.full) return
    // A full range starts again; otherwise a later day ends it.
    if (checkOut || i <= from) {
      setCheckIn(d.id)
      setCheckOut(null)
      onDatesChange?.(d.id, null)
    } else {
      // Not across a sold-out night.
      if (days.slice(from, i).some((x) => x.full)) return
      setCheckOut(d.id)
      onDatesChange?.(checkIn, d.id)
    }
  }

  const changeGuests = (n: number) => {
    const next = Math.min(Math.max(n, 1), maxGuests)
    setGuests(next)
    onGuestsChange?.(next)
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="h-[300px] bg-muted">
          {image ? (
            <Image source={{ uri: image }} accessibilityLabel={imageLabel} className="h-[300px] w-full" />
          ) : (
            <View accessibilityRole="image" accessibilityLabel={imageLabel} className="absolute inset-0">
              <DrawnPhoto />
            </View>
          )}
          <View className="absolute left-0 right-0 top-0 flex-row items-center gap-2 px-4 pt-2">
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="chevron-left" className="size-5 text-foreground" />
            </Pressable>
            <View className="flex-1" />
            <Pressable accessibilityRole="button" accessibilityLabel="Share this hotel" onPress={onShare} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="share" className="size-5 text-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={saved ? "Remove from saved" : "Save this hotel"} onPress={() => { setSaved(!saved); onSavedChange?.(!saved) }} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="heart" filled={saved} className={saved ? "size-5 text-primary" : "size-5 text-foreground"} />
            </Pressable>
          </View>
          <View className="absolute bottom-20 right-4">
            <Pressable accessibilityRole="button" accessibilityLabel={`See all ${photoCount} photographs`} onPress={onPhotos} className="h-11 flex-row items-center gap-1.5 rounded-full bg-card px-3.5 active:opacity-70">
              <Icon name="image" className="size-4 text-foreground" />
              <Text className="text-[13px] font-semibold text-foreground">1 / {photoCount}</Text>
            </Pressable>
          </View>
        </View>

        <View className="-mt-14 mx-4 rounded-3xl border border-border bg-card p-5 shadow-xl">
          <View className="flex-row items-start gap-3">
            <View className="flex-1">
              <Text className="text-[11px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">Boutique hotel</Text>
              <Text accessibilityRole="header" numberOfLines={1} className="mt-1 text-[28px] font-bold leading-9 tracking-tight text-card-foreground">{name}</Text>
              <View className="mt-1 flex-row items-center gap-1">
                <Icon name="pin" className="size-4 text-muted-foreground" />
                <Text numberOfLines={1} className="flex-1 text-sm text-muted-foreground">{area}</Text>
              </View>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Rated ${rating} out of 5, ${ratingWord}, from ${reviewCount} reviews. Read them`} onPress={onReviews} className="min-h-11 items-center rounded-2xl bg-muted px-3 py-2 active:opacity-70">
              <Text className="text-[26px] font-bold leading-8 tracking-tight text-foreground">{rating.toFixed(1)}</Text>
              <Text className="text-[11px] font-semibold text-foreground">{ratingWord}</Text>
              <Text className="text-[11px] text-muted-foreground">{reviewCount} reviews</Text>
            </Pressable>
          </View>
        </View>

        <View className="px-5 pt-6">
          <View className="flex-row gap-2">
            {[
              { label: "Check in", value: dayName(checkIn), time: checkInTime },
              { label: "Check out", value: dayName(checkOut), time: checkOutTime },
            ].map((b) => (
              <View key={b.label} className="flex-1 rounded-2xl border border-border bg-card px-4 py-3">
                <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">{b.label}</Text>
                <Text numberOfLines={1} className="mt-1 text-[17px] font-bold text-card-foreground">{b.value}</Text>
                <Text className="text-xs text-muted-foreground">{b.time}</Text>
              </View>
            ))}
          </View>

          <View className="mt-5 flex-row items-center justify-between">
            <Text accessibilityRole="header" className="text-[17px] font-bold text-foreground">{month}</Text>
            <View className="rounded-full bg-secondary px-3 py-1">
              <Text className="text-xs font-semibold text-secondary-foreground">{nights ? `${nights} night${nights === 1 ? "" : "s"}` : "Pick a check-out day"}</Text>
            </View>
          </View>

          <View className="mt-3 flex-row">
            {days.map((d, i) => {
              const end = i === from || i === to
              const inside = nights > 0 && i > from && i < to
              const band = nights > 0 && i >= from && i <= to
              return (
                <Pressable
                  key={d.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${d.weekday} ${d.date}${d.full ? ", sold out" : d.price ? `, from ${money(d.price)}` : ""}${i === from ? ", check in" : i === to ? ", check out" : inside ? ", in your stay" : ""}`}
                  accessibilityState={{ selected: end || inside, disabled: d.full }}
                  disabled={d.full}
                  onPress={() => pick(i)}
                  className="min-h-11 flex-1 items-center"
                >
                  <Text className="mb-1.5 text-[11px] font-semibold text-muted-foreground">{d.weekday.slice(0, 1)}</Text>
                  <View className="h-11 w-full items-center justify-center">
                    {band ? <View className="absolute bottom-0 top-0 bg-muted" style={{ left: i === from ? "50%" : 0, right: i === to ? "50%" : 0 }} /> : null}
                    <View className={end ? "size-11 items-center justify-center rounded-full bg-primary" : "size-11 items-center justify-center rounded-full"}>
                      <Text className={end ? "text-base font-bold text-primary-foreground" : d.full ? "text-base text-muted-foreground line-through" : "text-base font-semibold text-foreground"}>{d.date}</Text>
                    </View>
                  </View>
                  <Text className={band ? "mt-1.5 text-[10px] font-semibold text-foreground" : "mt-1.5 text-[10px] text-muted-foreground"}>{d.full ? "Full" : d.price ? money(d.price) : " "}</Text>
                </Pressable>
              )
            })}
          </View>

          <View className="mt-5 flex-row items-center gap-3 rounded-2xl bg-muted px-4 py-3">
            <View className="size-10 items-center justify-center rounded-full bg-background">
              <Icon name="users" className="size-5 text-foreground" />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-semibold text-foreground">Guests</Text>
              <Text className="text-xs text-muted-foreground">Up to {maxGuests} a room</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="One guest fewer" accessibilityState={{ disabled: guests <= 1 }} disabled={guests <= 1} onPress={() => changeGuests(guests - 1)} className="size-11 items-center justify-center rounded-full border border-border bg-background active:opacity-70 disabled:opacity-60">
              <Icon name="minus" className="size-5 text-foreground" />
            </Pressable>
            <Text accessibilityLabel={`${guests} guests`} className="w-7 text-center text-[22px] font-bold text-foreground">{guests}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="One more guest" accessibilityState={{ disabled: guests >= maxGuests }} disabled={guests >= maxGuests} onPress={() => changeGuests(guests + 1)} className="size-11 items-center justify-center rounded-full border border-border bg-background active:opacity-70 disabled:opacity-60">
              <Icon name="plus" className="size-5 text-foreground" />
            </Pressable>
          </View>

          <View className="mt-7 flex-row items-end justify-between">
            <Text accessibilityRole="header" className="text-xl font-bold text-foreground">Choose a room</Text>
            <Text className="text-xs text-muted-foreground">Per night, before tax</Text>
          </View>
          <View accessibilityRole="radiogroup" accessibilityLabel="Room" className="mt-3 gap-3">
            {rooms.map((r) => {
              const on = r.id === room?.id
              const fits = guests <= r.sleeps
              return (
                <Pressable
                  key={r.id}
                  accessibilityRole="radio"
                  accessibilityLabel={`${r.name}, ${r.detail}, ${money(r.price)} a night${fits ? "" : `, sleeps ${r.sleeps}`}`}
                  accessibilityState={{ checked: on, disabled: !fits }}
                  disabled={!fits}
                  onPress={() => { setRoomId(r.id); onRoomChange?.(r.id) }}
                  className={on ? "rounded-3xl border-2 border-foreground bg-card p-4 active:opacity-80" : "rounded-3xl border-2 border-border bg-card p-4 active:opacity-80 disabled:opacity-60"}
                >
                  <View className="flex-row items-start gap-3">
                    <View className="flex-1">
                      <Text className="text-[17px] font-bold text-card-foreground">{r.name}</Text>
                      <Text className="mt-0.5 text-[13px] text-muted-foreground">{r.detail} · sleeps {r.sleeps}</Text>
                    </View>
                    <View className={on ? "size-6 items-center justify-center rounded-full bg-primary" : "size-6 rounded-full border-2 border-border"}>
                      {on ? <Icon name="check" strokeWidth={2.5} className="size-3.5 text-primary-foreground" /> : null}
                    </View>
                  </View>
                  {r.perks?.length ? (
                    <View className="mt-3 flex-row flex-wrap gap-1.5">
                      {r.perks.map((p) => (
                        <View key={p} className="rounded-full border border-border bg-muted px-2.5 py-1">
                          <Text className="text-xs font-medium text-foreground">{p}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  <View className="mt-3 flex-row items-end justify-between border-t border-border pt-3">
                    <View className="flex-row items-end gap-1">
                      <Text className="text-[26px] font-bold leading-8 tracking-tight text-card-foreground">{money(r.price)}</Text>
                      <Text className="pb-1 text-[13px] text-muted-foreground">/ night</Text>
                    </View>
                    {r.note ? <Text className="pb-1 text-xs font-medium text-muted-foreground">{fits ? r.note : `Sleeps ${r.sleeps}`}</Text> : !fits ? <Text className="pb-1 text-xs font-medium text-muted-foreground">Sleeps {r.sleeps}</Text> : null}
                  </View>
                </Pressable>
              )
            })}
          </View>
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-4 border-t border-border bg-card px-5 pb-3 pt-3">
        <View className="flex-1">
          <Text className="text-[28px] font-bold leading-8 tracking-tight text-card-foreground">{nights ? money(total) : money(0)}</Text>
          <Text numberOfLines={1} className="text-xs text-muted-foreground">{nights ? `${nights} night${nights === 1 ? "" : "s"}, ${guests} guest${guests === 1 ? "" : "s"}, fees in` : "Pick your dates"}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !nights || reserved }}
          disabled={!nights || reserved}
          onPress={() => room && checkOut && onReserve?.({ checkIn, checkOut, guests, room: room.id, total })}
          className="h-14 min-w-[148px] flex-row items-center justify-center gap-2 rounded-full bg-primary px-6 active:opacity-80 disabled:opacity-60"
        >
          {reserved ? <Icon name="check" strokeWidth={2.5} className="size-5 text-primary-foreground" /> : null}
          <Text className="text-base font-bold text-primary-foreground">{reserved ? "Reserved" : "Reserve"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
