# Figma report: new prop required

Target: the design file in `.figma/manifest.json` → `sources.main`, page `0:1`.
One frame per run. Copy is neutral, professional Spanish.

## Placement

- Find or create a Section named `Reportes de props` on page `0:1`; place each report frame inside it.
- Stack new frames below the previous ones (vertical gap 64). Never overwrite an earlier report.
- Frame: vertical auto-layout, padding 32, gap 16, width 720, fill bound to a surface token variable.
- Text styles and colours bound to the file's variables; no raw hex.

## Frame name

`Reporte · <Componente> · <AAAA-MM-DD>`

## Content (Spanish)

```
Título:     Prop nueva requerida: <Componente>.<prop>

Resumen:    Al traducir el estilo JSON de <Componente> a CSS, el eje "<eje>" no se puede
            expresar con las props ni los atributos de Base UI. Hace falta una prop propia.

Tabla:      Eje | Valores | Clasificación | Selector CSS / Prop nueva
            (una fila por eje del JSON, incluidas las que no requieren prop)

Propuesta:  Nombre: <prop>
            Tipo: '<a>' | '<b>' | …
            Valor por defecto: '<a>'
            Atributo: data-ds-<prop>

Por qué Base UI no alcanza:
            <props.json y DataAttributes revisados; qué falta>

Huecos de tokens:
            <valores sin token en .figma/maps/tokens.json, o "Ninguno">

Estado:     Pendiente de aprobación. Si sigue el patrón del ADR 0011 no requiere un ADR nuevo
            (ADR 0003, regla 5); solo lo requiere si se aparta de ese patrón.
```

## Validation

Capture a screenshot of the frame; check text fits and nothing overlaps. Max 3 fix iterations.
