/**
 * DEMO SOLO PARA DESARROLLO: simula "amigos que van" para ver cómo se ve la sección "Algunos de tus amigos
 * irán" antes de la Fase 6 (asistencia y amigos reales). Nunca se usa en un build de producción (DEV falso)
 * y se apaga con VITE_DEMO_AMIGOS=false. Cuando llegue la Fase 6 los datos reales reemplazan este módulo.
 */

const AVATARES = [
  { id: 'vale', nombre: 'Vale', src: '/img/Avatars/Avatar 1.jpg' },
  { id: 'tomi', nombre: 'Tomi', src: '/img/Avatars/Avatar 2.jpg' },
  { id: 'cami', nombre: 'Cami', src: '/img/Avatars/Avatar 3.jpg' },
  { id: 'nico', nombre: 'Nico', src: '/img/Avatars/Avatar 4.jpg' },
  { id: 'juli', nombre: 'Juli', src: '/img/Avatars/Avatar 5.jpg' },
  { id: 'lu', nombre: 'Lu', src: '/img/Avatars/Avatar 6.jpg' },
  { id: 'fede', nombre: 'Fede', src: '/img/Avatars/Avatar 7.jpg' },
]

// Cantidad de amigos por tarjeta (incluye casos con "+N")
const CANTIDADES = [3, 2, 7, 4, 5, 3]

export function demoAmigosActivo() {
  return Boolean(import.meta.env.DEV) && import.meta.env.VITE_DEMO_AMIGOS !== 'false'
}

/** `[{ evento, amigos: [{ id, src, alt }] }]` para hasta 6 eventos reales de la lista. */
export function amigosDemoParaEventos(eventos, activo = demoAmigosActivo()) {
  if (!activo || !Array.isArray(eventos) || eventos.length === 0) return []
  return eventos.slice(0, 6).map((evento, i) => {
    const cantidad = CANTIDADES[i % CANTIDADES.length]
    const amigos = Array.from({ length: cantidad }, (_, k) => {
      const a = AVATARES[(i + k) % AVATARES.length]
      return { id: `${a.id}-${i}-${k}`, src: a.src, alt: a.nombre }
    })
    return { evento, amigos }
  })
}
