import * as React from "react"

import { Profile } from "../profile"

export default function ProfileDemo() {
  const [nav, setNav] = React.useState("profile")
  return <Profile activeNav={nav} onNavigate={setNav} />
}
