import * as React from "react"

import { Cart, type CartItem } from "../cart"

const START: CartItem[] = [
  { id: "mug", name: "Stoneware mug", option: "Oat glaze, 350 ml", price: 24, quantity: 2, art: "mug" },
  { id: "lamp", name: "Arc desk lamp", option: "Brushed steel", price: 89, quantity: 1, art: "lamp" },
  { id: "candle", name: "Cedar candle", option: "Large, 60 hours", price: 32.5, quantity: 1, art: "candle" },
]

export default function CartDemo() {
  const [items, setItems] = React.useState(START)
  return (
    <Cart
      items={items}
      promoHint="Try FIELD10 for 10% off."
      onBack={() => {}}
      onQuantityChange={(id, quantity) => setItems((now) => now.map((item) => (item.id === id ? { ...item, quantity } : item)))}
      onRemove={(id) => setItems((now) => now.filter((item) => item.id !== id))}
      onBrowse={() => setItems(START)}
    />
  )
}
