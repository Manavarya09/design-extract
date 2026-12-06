import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { Article } from "../article"

export default function ArticleDemo() {
  return (
    <Article
      image={photo("forest-rails")}
      imageLabel={photoAlt("forest-rails")}
      caption="The old branch line north of Marlow Cross, closed since the last sleeper ran on it."
    />
  )
}
