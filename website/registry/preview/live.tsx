// Live props for the preview pages of sections, UI components and mobile
// screens. The library page posts the props a person has changed; the item's
// main component (wrapped by the build, see scripts/library-shared.mjs) takes
// them over whatever its demo passes, so the demo keeps its own content and
// state and only the changed props differ. Only plain values get through.

import * as React from "react"

type Live = { component: string; values: Record<string, string | number | boolean> } | null

const LiveContext = React.createContext<Live>(null)

const plain = (v: unknown) =>
  typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && v.length <= 200)

export function LiveRoot({ slug, component, children }: { slug: string; component: string; children: React.ReactNode }) {
  const [live, setLive] = React.useState<Live>(null)
  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || !event.data || event.data.dlLive !== slug || !event.data.values) return
      const values: Record<string, string | number | boolean> = {}
      for (const [k, v] of Object.entries(event.data.values as Record<string, unknown>)) {
        if (/^[a-zA-Z]\w{0,40}$/.test(k) && plain(v)) values[k] = v as string | number | boolean
      }
      setLive({ component, values })
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [slug, component])
  return <LiveContext.Provider value={live}>{children}</LiveContext.Provider>
}

// The main component, taking the live props when they are for it.
export function live<P extends object>(Component: React.ComponentType<P>, name: string) {
  function LiveComponent(props: P) {
    const o = React.useContext(LiveContext)
    return <Component {...props} {...(o && o.component === name ? (o.values as Partial<P>) : {})} />
  }
  LiveComponent.displayName = `Live(${name})`
  return LiveComponent
}
