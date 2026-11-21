/**
 * Contraste WCAG 2.1 como funciones puras (sin dependencias).
 * Colores admitidos: #rgb, #rrggbb, #rrggbbaa, rgb() y rgba().
 */

/** Convierte un color CSS a `{ r, g, b, a }` (r/g/b 0-255, a 0-1). Lanza con el valor si no se entiende. */
export function parsearColor(valor) {
  const texto = String(valor).trim().toLowerCase()
  let m = /^#([0-9a-f]{3})$/.exec(texto)
  if (m) {
    const [r, g, b] = [...m[1]].map((c) => parseInt(c + c, 16))
    return { r, g, b, a: 1 }
  }
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(texto)
  if (m) {
    const n = (i) => parseInt(m[1].slice(i, i + 2), 16)
    return { r: n(0), g: n(2), b: n(4), a: m[2] ? parseInt(m[2], 16) / 255 : 1 }
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]*)\s*)?\)$/.exec(texto)
  if (m) {
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined || m[4] === '' ? 1 : Number(m[4]) }
  }
  throw new Error(`Color no válido: "${valor}"`)
}

/** `{ r, g, b }` → `#rrggbb` (redondea y acota a 0-255). */
export function aHex({ r, g, b }) {
  const canal = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${canal(r)}${canal(g)}${canal(b)}`
}

/** Compone un color (posiblemente translúcido) sobre un fondo opaco y devuelve `#rrggbb`. */
export function componer(color, fondo) {
  const c = parsearColor(color)
  const f = parsearColor(fondo)
  const mezcla = (x, y) => x * c.a + y * (1 - c.a)
  return aHex({ r: mezcla(c.r, f.r), g: mezcla(c.g, f.g), b: mezcla(c.b, f.b) })
}

/** Luminancia relativa (0-1) de un color opaco. */
export function luminancia(color) {
  const { r, g, b } = parsearColor(color)
  const lin = (v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Relación de contraste WCAG entre dos colores opacos (1 a 21). */
export function ratioContraste(a, b) {
  const [la, lb] = [luminancia(a), luminancia(b)]
  const [claro, oscuro] = la >= lb ? [la, lb] : [lb, la]
  return (claro + 0.05) / (oscuro + 0.05)
}
