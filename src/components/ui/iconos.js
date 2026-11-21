/**
 * Set de íconos SVG (viewBox 24, trazo currentColor). Cada ícono es una lista de formas
 * `[etiqueta, atributos]`. Los nombres en MAYÚSCULAS son los valores de TipoLugar.
 * Los tipos sin dibujo propio usan "pin".
 */
/** Forma SVG: `[etiqueta, atributos, hijos?]` (los hijos permiten agrupar con <g>). */
const t = (etiqueta, atributos, hijos) => (hijos ? [etiqueta, atributos, hijos] : [etiqueta, atributos])

export const ICONOS = {
  inicio: [t('path', { d: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' })],
  buscar: [t('circle', { cx: 11, cy: 11, r: 7 }), t('path', { d: 'm20 20-3.5-3.5' })],
  amigos: [
    t('circle', { cx: 9, cy: 8, r: 3.5 }),
    t('path', { d: 'M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5' }),
    t('circle', { cx: 17, cy: 9, r: 2.5 }),
    t('path', { d: 'M17 14c2.4 0 4 1.6 4.5 4.5' }),
  ],
  carrito: [
    t('path', { d: 'M3 4h2l2.2 11h10.6L20 7H6.2' }),
    t('circle', { cx: 9, cy: 19.5, r: 1.5 }),
    t('circle', { cx: 17, cy: 19.5, r: 1.5 }),
  ],
  campana: [t('path', { d: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z' }), t('path', { d: 'M10 20a2 2 0 0 0 4 0' })],
  chevron: [t('path', { d: 'm9 6 6 6-6 6' })],
  check: [t('path', { d: 'm5 12.5 4.5 4.5L19 7.5' })],
  mas: [t('path', { d: 'M12 5v14M5 12h14' })],
  play: [t('path', { d: 'M8 5v14l11-7z', fill: 'currentColor' })],
  // Salir esta noche: persona caminando sobre la calle bajo una luna creciente.
  // Clases para la microinteracción del botón del banner (paso adelante + brillo de la luna).
  salir: [
    t('g', { className: 'ui-salir__caminante' }, [
      t('circle', { cx: 9.3, cy: 4.4, r: 2, fill: 'currentColor', stroke: 'none' }),
      t('path', { d: 'M4.6 19.7l2.8-5.6' }),
      t('path', { d: 'M7.4 14.1l2.4 2.2v3.4' }),
      t('path', { d: 'M7.4 14.1l1.2-5.6' }),
      t('path', { d: 'M8.6 8.5L5 10.2v2.9' }),
      t('path', { d: 'M8.6 8.5l2.1 2.8 2.7.9' }),
    ]),
    t('path', { className: 'ui-salir__luna', d: 'M20.4 8.6A3.6 3.6 0 1 1 16.8 2.6a2.8 2.8 0 0 0 3.6 6z', fill: 'currentColor', stroke: 'none' }),
    t('path', { d: 'M2.5 21.7h19' }),
  ],
  pin: [t('path', { d: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z' }), t('circle', { cx: 12, cy: 9.5, r: 2.5 })],
  cerrar: [t('path', { d: 'm6 6 12 12M18 6 6 18' })],
  menu: [t('path', { d: 'M4 7h16M4 12h16M4 17h16' })],
  sol: [t('circle', { cx: 12, cy: 12, r: 4 }), t('path', { d: 'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' })],
  luna: [t('path', { d: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z' })],
  corazon: [t('path', { d: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z' })],
  ok: [t('circle', { cx: 12, cy: 12, r: 9 }), t('path', { d: 'm8 12.5 2.8 2.8L16 9.5' })],
  alerta: [t('path', { d: 'M12 4 2.5 20h19z' }), t('path', { d: 'M12 10v4.5M12 17.5v.01' })],
  info: [t('circle', { cx: 12, cy: 12, r: 9 }), t('path', { d: 'M12 11v6M12 7.5v.01' })],
  error: [t('circle', { cx: 12, cy: 12, r: 9 }), t('path', { d: 'm9 9 6 6M15 9l-6 6' })],
  filtros: [t('path', { d: 'M4 7h9M17 7h3M4 17h3M11 17h9' }), t('circle', { cx: 15, cy: 7, r: 2 }), t('circle', { cx: 9, cy: 17, r: 2 })],
  todo: [
    t('rect', { x: 4, y: 4, width: 7, height: 7, rx: 2 }),
    t('rect', { x: 13, y: 4, width: 7, height: 7, rx: 2 }),
    t('rect', { x: 4, y: 13, width: 7, height: 7, rx: 2 }),
    t('rect', { x: 13, y: 13, width: 7, height: 7, rx: 2 }),
  ],
  BOLICHE: [
    t('circle', { cx: 12, cy: 13, r: 7 }),
    t('path', { d: 'M12 6V2M5 13h14M12 6c-2 2-3 4.5-3 7s1 5 3 7M12 6c2 2 3 4.5 3 7s-1 5-3 7' }),
  ],
  BAR: [t('path', { d: 'M5 4h14l-7 8zM12 12v8M8 20h8' })],
  FESTIVAL: [t('path', { d: 'M3 20 12 4l9 16zM12 4v16M9 20l3-6 3 6' })],
  STAND_UP: [t('rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }), t('path', { d: 'M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6' })],
  TEATRO: [t('path', { d: 'M4 5h10v6a5 5 0 0 1-10 0zM10 9h10v6a5 5 0 0 1-10 0' })],
  PENA: [t('circle', { cx: 9, cy: 15, r: 5 }), t('path', { d: 'm12 12 8-8M17 4l3 3' }), t('circle', { cx: 9, cy: 15, r: 1.5 })],
  CONCIERTO: [t('path', { d: 'M9 18V6l10-2v12' }), t('circle', { cx: 7, cy: 18, r: 2.5 }), t('circle', { cx: 17, cy: 16, r: 2.5 })],
  RESTAURANTE: [t('path', { d: 'M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.5 1.5-3 5-3 8h3' })],
  MUSEO: [t('path', { d: 'M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18' })],
  CINE: [t('rect', { x: 3, y: 6, width: 18, height: 13, rx: 2 }), t('path', { d: 'm3 10 18-4M8 8v-2M13 7V5' })],
  CENTRO_CULTURAL: [
    t('path', { d: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.2.3-2.3 1.7-2.3H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z' }),
    t('circle', { cx: 7.5, cy: 11, r: 1 }),
    t('circle', { cx: 10, cy: 7.5, r: 1 }),
    t('circle', { cx: 14.5, cy: 7.5, r: 1 }),
  ],
  FERIA: [
    t('path', { d: 'M3 9l1.5-5h15L21 9' }),
    t('path', { d: 'M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0' }),
    t('path', { d: 'M5 12v8h14v-8M10 20v-5h4v5' }),
  ],
  CINE_AIRE_LIBRE: [
    t('rect', { x: 3, y: 4, width: 18, height: 11, rx: 2 }),
    t('path', { d: 'M12 15v5M8 20h8' }),
    t('path', { d: 'M14.5 8.5a3 3 0 1 1-3.5-3 2.4 2.4 0 0 0 3.5 3z' }),
  ],
  CASINO: [
    t('rect', { x: 4, y: 4, width: 16, height: 16, rx: 3 }),
    t('circle', { cx: 8.5, cy: 8.5, r: 0.9 }),
    t('circle', { cx: 15.5, cy: 8.5, r: 0.9 }),
    t('circle', { cx: 12, cy: 12, r: 0.9 }),
    t('circle', { cx: 8.5, cy: 15.5, r: 0.9 }),
    t('circle', { cx: 15.5, cy: 15.5, r: 0.9 }),
  ],
  BODEGA: [t('path', { d: 'M10 3h4v4c0 1 2 2 2 4v9a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-9c0-2 2-3 2-4z' }), t('path', { d: 'M8 14h8' })],
  DEGUSTACION: [t('path', { d: 'M7 3h10c0 5-1.5 8-5 8S7 8 7 3zM12 11v9M8 20h8' })],
}

export const ICONO_RESPALDO = 'pin'
