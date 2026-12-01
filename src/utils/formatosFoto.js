/**
 * Formatos del editor de fotos: el mismo editor sirve a la Fototeca, a las fotos de un evento y al logo y las fotos de
 * un lugar. Un formato fija la proporción del marco de recorte (que sale siempre de la salida), el tamaño de
 * exportación y qué herramientas se ofrecen. `FOTOTECA` es el defecto: sin `formato` el editor se comporta como siempre.
 *
 * - `salida`: píxeles exactos del archivo exportado (el marco de recorte tiene la misma proporción).
 * - `leyenda`, `capas` (texto, stickers y marco decorativo) y `borradores`: herramientas propias de la Fototeca.
 * - `circular`: la vista previa y el resultado se muestran recortados en círculo (el archivo exportado es cuadrado).
 */

export const FOTOTECA = Object.freeze({
  id: 'fototeca',
  salida: Object.freeze({ ancho: 1080, alto: 1350 }),
  leyenda: true,
  capas: true,
  borradores: true,
  circular: false,
})

export const EVENTO_PORTADA = Object.freeze({
  id: 'evento-portada',
  salida: Object.freeze({ ancho: 1080, alto: 1350 }),
  leyenda: false,
  capas: false,
  borradores: false,
  circular: false,
})

export const LUGAR_LOGO = Object.freeze({
  id: 'lugar-logo',
  salida: Object.freeze({ ancho: 512, alto: 512 }),
  leyenda: false,
  capas: false,
  borradores: false,
  circular: true,
})

export const LUGAR_PORTADA = Object.freeze({
  id: 'lugar-portada',
  salida: Object.freeze({ ancho: 1600, alto: 1000 }),
  leyenda: false,
  capas: false,
  borradores: false,
  circular: false,
})

export const FORMATOS = Object.freeze({
  [FOTOTECA.id]: FOTOTECA,
  [EVENTO_PORTADA.id]: EVENTO_PORTADA,
  [LUGAR_LOGO.id]: LUGAR_LOGO,
  [LUGAR_PORTADA.id]: LUGAR_PORTADA,
})

/** Proporción ancho/alto del marco de recorte de un formato. */
export const aspectoDe = (formato = FOTOTECA) => formato.salida.ancho / formato.salida.alto
