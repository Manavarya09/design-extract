import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { DatingProfile, type DatingProfilePerson } from "../dating-profile"

// Each card's photograph is a place or a thing the person loves, never a face.
const PEOPLE: DatingProfilePerson[] = [
  {
    id: "ines",
    firstName: "Ines",
    age: 29,
    distance: "3 km away",
    about: "Ceramicist",
    verified: true,
    image: photo("lake-dock"),
    imageLabel: photoAlt("lake-dock"),
    prompts: [
      { label: "A perfect Sunday", answer: "An early swim off the dock, a long lunch, then the wheel until the light goes." },
      { label: "I'm known for", answer: "Bringing a thermos of tea on every hike, even in August." },
    ],
    interests: ["Wild swimming", "Pottery", "Film photos", "Hiking", "Jazz records"],
  },
  {
    id: "noor",
    firstName: "Noor",
    age: 31,
    distance: "6 km away",
    about: "Sound engineer",
    image: photo("turntable"),
    imageLabel: photoAlt("turntable"),
    prompts: [
      { label: "A perfect Sunday", answer: "Digging through a record fair, then cooking something slow for friends." },
      { label: "I'm known for", answer: "A playlist for every possible mood, and some impossible ones." },
    ],
    interests: ["Vinyl", "Cooking", "Cycling", "Live music"],
  },
  {
    id: "teo",
    firstName: "Teo",
    age: 27,
    distance: "9 km away",
    about: "Botanist",
    verified: true,
    image: photo("terrarium"),
    imageLabel: photoAlt("terrarium"),
    prompts: [
      { label: "A perfect Sunday", answer: "Repotting everything on the balcony and losing track of time." },
      { label: "I'm known for", answer: "Knowing the Latin name of every weed in your garden." },
    ],
    interests: ["Plants", "Bouldering", "Board games", "Markets"],
  },
]

// Each button sends the open card to the back, so the stack never runs out.
export default function DatingProfileDemo() {
  const [people, setPeople] = React.useState(PEOPLE)
  const next = () => setPeople(([first, ...rest]) => [...rest, first])
  return <DatingProfile people={people} onPass={next} onSuperLike={next} onLike={next} />
}
