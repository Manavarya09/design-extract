// The surface a UI component's demo sits on in its preview page.

import * as React from "react"

export function UiCanvas({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-background px-5 py-10 text-foreground sm:px-10 sm:py-14">
      <div className="mx-auto w-full max-w-5xl">{children}</div>
    </div>
  )
}
