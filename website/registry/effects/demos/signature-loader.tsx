import * as React from "react"

import { SignatureLoader, type SignatureLoaderProps } from "../signature-loader"

export default function Demo(props: SignatureLoaderProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <div className="grid scale-[2.3] place-items-center">
          <SignatureLoader {...rest} />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="grid w-full max-w-md min-w-0 justify-items-center">
        <SignatureLoader {...rest} className="w-64" />
        <p className="mt-10 max-w-[40ch] text-sm text-muted-foreground">
          Shown while the diary loads. The mark is one path, so any logo drawn as a line can take its place.
        </p>
      </div>
    </div>
  )
}
