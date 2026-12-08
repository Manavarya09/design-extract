import * as React from "react"

import { OrbitIntegrations, type OrbitIntegrationsProps } from "../orbit-integrations"

export default function Demo({ thumb, ...props }: OrbitIntegrationsProps & { thumb?: boolean }) {
  return <OrbitIntegrations {...props} className={thumb ? "py-12 sm:py-14" : undefined} />
}
