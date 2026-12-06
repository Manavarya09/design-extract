import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { MealDetail } from "../meal-detail"

export default function MealDetailDemo() {
  const [size, setSize] = React.useState("regular")
  const [picked, setPicked] = React.useState<string[]>(["avocado"])
  const [quantity, setQuantity] = React.useState(1)
  const [liked, setLiked] = React.useState(false)

  return (
    <MealDetail
      image={photo("salad-bowl", true)}
      imageLabel={photoAlt("salad-bowl")}
      size={size}
      onSizeChange={setSize}
      picked={picked}
      onToggleExtra={(id) => setPicked(picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id])}
      quantity={quantity}
      onQuantityChange={setQuantity}
      liked={liked}
      onLike={() => setLiked(!liked)}
      // Adding resets the choices, as the sheet would close.
      onAdd={() => {
        setQuantity(1)
        setPicked([])
      }}
    />
  )
}
