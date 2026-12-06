import * as React from "react"

import { ProductDetail } from "../product-detail"

export default function ProductDetailDemo() {
  const [added, setAdded] = React.useState(false)
  return (
    <ProductDetail
      added={added}
      onAddToBag={() => {
        setAdded(true)
        setTimeout(() => setAdded(false), 1600)
      }}
    />
  )
}
