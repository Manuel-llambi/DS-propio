# Report layout

One frame per screen on the page `Reportes de pantallas`. Create the page if missing; place frames in a
vertical stack, 96 px apart. Re-running a screen removes its frame and rebuilds it in the same place.

## Frame `<feature> / <screen>`

Auto-layout, vertical, `spacing/64` padding, `spacing/48` gap, fill `color/bg/default`.

1. **Header** — kicker `REPORTE DE PANTALLA`, title `<screen>`, a line with feature, date and the app's
   `design.md` path, and the counter `N elementos · a 🟢 · b 🟠 · c 🔴`.
2. **Comparison** — two columns, `spacing/48` apart, each with a caption (`Imagen de input`,
   `Mockup con el DS`):
   - Input: a frame at the image's size with the image as an `IMAGE` fill (`figma.createImage(bytes)`,
     `scaleMode: 'FIT'`). If the bytes cannot reach the bridge, draw a `color/bg/muted` placeholder with
     the image path and say so in the output.
   - Mockup: same size, `color/bg/default`, instances laid out to follow the image.
3. **Table** — `#` · Elemento · Marca · Componente y variante del DS · Qué falta o qué cambiar ·
   ¿En Flutter? · Destino. Header row `color/bg/muted`, rows `color/surface/default`, 1 px
   `color/border/subtle` separators, outer `color/border/default`, `radius/12`.

## Marks on the mockup

| Part         | Build                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Number badge | 24 × 24 circle, `radius/full`, fill `color/brand/default`, label `color/brand/on`, 12/16 600; top-left of the element, offset outside it                                           |
| 🟠 Adaptable | The closest instance; a frame around it with a 2 px `color/warning/border` stroke (`border-width/2`); a note below it, `color/warning/subtle` fill, `color/warning/text`, 12/16    |
| 🔴 Falta     | A frame at the element's size, `color/danger/subtle` fill, dashed 2 px `color/danger/border` stroke, centred label `color/danger/text` 14/20 600 with the missing component's name |

Use the instance's own properties to pick the closest variant (`setProperties`); never detach it.

## Type and variables

Text binds `Font size`, `Line height`, `Font family/sans` and `Font weight` variables, as the Workflow
page does. Load every font used by an instance's texts before editing them. Before building, look up every
variable named here; if one is missing, stop and report it as a DS gap instead of substituting a value.

## End-of-run checks

1. Every badge number has exactly one table row, and every row has one badge.
2. Walk the frame: no fill, stroke or text without a bound variable (instances excluded — they follow
   their masters).
3. `figma_capture_screenshot` of the frame; check overlaps, clipped text and badge placement.

Fix and repeat at most three times; report anything still failing.
