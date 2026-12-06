import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { Profile, type ProfileTile } from "../profile"

// A tile is about 110 points wide, so each one takes the small copy.
const tile = (id: string, name: string, by?: string): ProfileTile => ({
  id,
  image: photo(name, true),
  label: by ? `${photoAlt(name)}, by ${by}` : photoAlt(name),
})

const POSTS: ProfileTile[] = [
  tile("p1", "blue-bay"),
  tile("p2", "station"),
  tile("p3", "surf-rocks"),
  tile("p4", "white-town"),
  tile("p5", "pier"),
  tile("p6", "sunset-street"),
  tile("p7", "sea-cliff"),
  tile("p8", "red-boat"),
  tile("p9", "forest-coast"),
]

const SAVED: ProfileTile[] = [
  tile("s1", "misty-lake", "Ines"),
  tile("s2", "arches", "Tomas"),
  tile("s3", "lake-dock", "Wren"),
  tile("s4", "red-bridge", "Ines"),
  tile("s5", "mountain-ridge", "Odile"),
]

export default function ProfileDemo() {
  const [nav, setNav] = React.useState("profile")
  return <Profile posts={POSTS} saved={SAVED} activeNav={nav} onNavigate={setNav} />
}
