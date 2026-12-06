import { renderToString } from "react-dom/server"

import { demos } from "./demos"

export const slugs = Object.keys(demos)
export const render = (slug: string) => renderToString(<>{demos[slug]}</>)
