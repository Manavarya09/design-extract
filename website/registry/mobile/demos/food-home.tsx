import * as React from "react"

import { photo } from "../../preview/photos"
import { FoodHome, type FoodCategory, type FoodOffer, type FoodRestaurant } from "../food-home"

type Place = FoodRestaurant & { category: string }

const CATEGORIES: FoodCategory[] = [
  { id: "all", label: "All" },
  { id: "coffee", label: "Coffee" },
  { id: "bowls", label: "Bowls" },
  { id: "fruit", label: "Fruit" },
]

// Every photograph here is shown under 300 points wide, so the small copies do.
const OFFERS: FoodOffer[] = [
  { id: "first", kicker: "New here", title: "Free delivery on your first three orders", action: "Order now", image: photo("latte", true), look: "primary" },
  { id: "breakfast", kicker: "Every day until 10", title: "Breakfast bowls from $6", action: "See bowls", image: photo("strawberries", true), look: "secondary" },
  { id: "fruit", kicker: "This weekend", title: "$5 off fruit boxes", action: "See fruit", image: photo("grapes", true), look: "accent" },
]

const PLACES: Place[] = [
  { id: "redtable", category: "coffee", name: "Red Table Cafe", detail: "Coffee, pastries · $", rating: "4.8", time: "10-20 min", fee: "$0.99 delivery", image: photo("coffee-cup", true), saved: true },
  { id: "tallgrass", category: "bowls", name: "Tallgrass Bowls", detail: "Grain bowls, salads · $$", rating: "4.6", time: "15-25 min", fee: "Free delivery", image: photo("salad-bowl", true) },
  { id: "bramble", category: "fruit", name: "Bramble and Cream", detail: "Fruit pots, tarts · $$", rating: "4.7", time: "20-30 min", fee: "$1.99 delivery", image: photo("raspberries", true) },
  { id: "ember", category: "coffee", name: "Ember Roasters", detail: "Fresh beans, filter coffee · $$", rating: "4.9", time: "25-35 min", fee: "$2.49 delivery", image: photo("coffee-beans", true) },
]

// An offer's button opens the category it is about.
const OFFER_CATEGORY: Record<string, string> = { first: "all", breakfast: "bowls", fruit: "fruit" }

export default function FoodHomeDemo() {
  const [tab, setTab] = React.useState("home")
  const [category, setCategory] = React.useState("all")
  const [query, setQuery] = React.useState("")
  const [saved, setSaved] = React.useState<Record<string, boolean>>({ redtable: true })

  const words = query.trim().toLowerCase()
  const shown = PLACES.filter((p) => (category === "all" || p.category === category) && (!words || `${p.name} ${p.detail}`.toLowerCase().includes(words))).map((p) => ({ ...p, saved: Boolean(saved[p.id]) }))

  return (
    <FoodHome
      bagCount={2}
      query={query}
      onQueryChange={setQuery}
      searchPlaceholder="Coffee, bowls, places"
      categories={CATEGORIES}
      category={category}
      offers={OFFERS}
      onCategoryChange={setCategory}
      onOfferPress={(id) => setCategory(OFFER_CATEGORY[id] ?? "all")}
      restaurants={shown}
      onSaveChange={(id, on) => setSaved((map) => ({ ...map, [id]: on }))}
      tab={tab}
      onTabChange={setTab}
    />
  )
}
