import * as React from "react"

import { photo, photoAlt } from "../../preview/photos"
import { PhotoEditor } from "../photo-editor"
import type { PhotoToolId } from "../photo-editor"

const START: Partial<Record<PhotoToolId, number>> = { light: 24, contrast: 12, warmth: -8 }

export default function PhotoEditorDemo() {
  const [tool, setTool] = React.useState<PhotoToolId>("light")
  const [values, setValues] = React.useState(START)
  const [original, setOriginal] = React.useState(false)
  return (
    <PhotoEditor
      image={photo("red-boat")}
      imageLabel={photoAlt("red-boat")}
      caption="Harbour, Sunday morning · 4032 × 3024"
      tool={tool}
      onToolChange={setTool}
      values={values}
      onValueChange={(id, v) => setValues({ ...values, [id]: v })}
      showOriginal={original}
      onShowOriginalChange={setOriginal}
      onCancel={() => setValues(START)}
    />
  )
}
