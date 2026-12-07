import * as React from "react"

import { Search } from "../search"

export default function SearchDemo() {
  const [recent, setRecent] = React.useState(["harbours", "Imre Calloway", "bread"])
  return (
    <Search
      recent={recent}
      onRemoveRecent={(term) => setRecent(recent.filter((entry) => entry !== term))}
      onClearRecent={() => setRecent([])}
      onSearch={(term) => setRecent([term, ...recent.filter((entry) => entry !== term)].slice(0, 4))}
    />
  )
}
