import { describe, it, expect } from 'vitest'

const fuentes = import.meta.glob(['/src/**/*.{js,jsx}', '!/src/**/*.test.{js,jsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** Las rutas de seguimiento anteriores (con el id del actor en el path y listas de ids) ya no existen en el backend. */
describe('rutas sociales eliminadas', () => {
  it.each(['dejar-seguir', 'eliminar-seguidor', 'sigue-a', '/detalles', '/seguir/'])(
    'ningún código de la app usa "%s"',
    (rastro) => {
      const usos = Object.entries(fuentes)
        .filter(([, codigo]) => codigo.includes(rastro))
        .map(([archivo]) => archivo)
      expect(usos).toEqual([])
    }
  )

  it('UserService ya no expone las funciones viejas basadas en listas de ids', async () => {
    const { UserService } = await import('./services/UserService')
    for (const vieja of ['obtenerSeguidores', 'obtenerSeguidos', 'obtenerSeguidosDetalles', 'eliminarSeguidor']) {
      expect(UserService[vieja], vieja).toBeUndefined()
    }
  })
})
