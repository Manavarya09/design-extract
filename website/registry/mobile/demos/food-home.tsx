import * as React from "react"

import { FoodHome, type FoodRestaurant } from "../food-home"

type Place = FoodRestaurant & { category: string }

const PLACES: Place[] = [
  { id: "ember", category: "pizza", name: "Ember and Rye", detail: "Wood-fired pizza · $$", rating: "4.8", time: "20-30 min", fee: "$1.99 delivery", art: "pizza", saved: true },
  { id: "tallgrass", category: "bowls", name: "Tallgrass Bowls", detail: "Grain bowls, salads · $", rating: "4.6", time: "15-25 min", fee: "Free delivery", art: "bowl" },
  { id: "copper", category: "burgers", name: "Copper Griddle", detail: "Burgers, shakes · $$", rating: "4.7", time: "25-35 min", fee: "$2.49 delivery", art: "burger" },
  { id: "kumo", category: "sushi", name: "Kumo Counter", detail: "Sushi, rice bowls · $$$", rating: "4.9", time: "30-40 min", fee: "$3.49 delivery", art: "sushi" },
  { id: "slice", category: "pizza", name: "Corner Slice Co", detail: "Pizza by the slice · $", rating: "4.4", time: "10-20 min", fee: "Free delivery", art: "pizza" },
  { id: "patty", category: "burgers", name: "Patty Lane", detail: "Smash burgers · $", rating: "4.5", time: "20-30 min", fee: "$0.99 delivery", art: "burger" },
]

// An offer's button opens the category it is about.
const OFFER_CATEGORY: Record<string, string> = { first: "all", lunch: "bowls", pair: "burgers" }

export default function FoodHomeDemo() {
  const [tab, setTab] = React.useState("home")
  const [category, setCategory] = React.useState("all")
  const [query, setQuery] = React.useState("")
  const [saved, setSaved] = React.useState<Record<string, boolean>>({ ember: true })

  const words = query.trim().toLowerCase()
  const shown = PLACES.filter((p) => (category === "all" || p.category === category) && (!words || `${p.name} ${p.detail}`.toLowerCase().includes(words))).map((p) => ({ ...p, saved: Boolean(saved[p.id]) }))

  return (
    <FoodHome
      bagCount={2}
      query={query}
      onQueryChange={setQuery}
      category={category}
      onCategoryChange={setCategory}
      onOfferPress={(id) => setCategory(OFFER_CATEGORY[id] ?? "all")}
      restaurants={shown}
      onSaveChange={(id, on) => setSaved((map) => ({ ...map, [id]: on }))}
      tab={tab}
      onTabChange={setTab}
    />
  )
}
