import * as React from "react"

import { LetterCradle, type LetterCradleProps } from "../letter-cradle"

export default function Demo(props: LetterCradleProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center px-10">
        <LetterCradle {...rest} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="w-full max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor keeps the waiting list moving</p>
        <LetterCradle {...rest} className="mt-2" />
        <p className="mx-auto mt-6 max-w-[44ch] text-body text-muted-foreground">
          Pull a letter to one side and let it go, or brush the pointer through the word.
        </p>
      </div>
    </div>
  )
}
