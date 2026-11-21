import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/notificacionesService', () => ({
  notificacionesService: { noLeidas: vi.fn() },
}))

import { notificacionesService } from '../../services/notificacionesService'
import HeaderAcciones from './HeaderAcciones'

function renderAcciones(usuario = { id: 'u1', roles: ['USER'] }) {
  return render(
    <MemoryRouter>
      <HeaderAcciones
        movil={false}
        usuario={usuario}
        foto=""
        cantidadCarrito={0}
        mostrarBuscar={false}
        menuAbierto={false}
        botonUsuarioRef={{ current: null }}
        menuUsuarioRef={{ current: null }}
        onCerrar={() => {}}
      />
    </MemoryRouter>
  )
}

beforeEach(() => {
  notificacionesService.noLeidas.mockReset().mockResolvedValue(0)
})

describe('Campana de notificaciones', () => {
  it('sin sesión no hay campana y no se consulta el contador', () => {
    renderAcciones(null)
    expect(screen.queryByRole('link', { name: /Notificaciones/ })).not.toBeInTheDocument()
    expect(notificacionesService.noLeidas).not.toHaveBeenCalled()
  })

  it('con 0 no muestra insignia y el nombre accesible es solo "Notificaciones"', async () => {
    renderAcciones()
    const campana = await screen.findByRole('link', { name: 'Notificaciones' })
    await waitFor(() => expect(notificacionesService.noLeidas).toHaveBeenCalled())
    expect(campana.querySelector('.ui-contador')).toBeNull()
  })

  it('con 3 muestra "3" y el nombre accesible incluye la cantidad', async () => {
    notificacionesService.noLeidas.mockResolvedValue(3)
    renderAcciones()
    const campana = await screen.findByRole('link', { name: 'Notificaciones, 3 sin leer' })
    expect(campana).toHaveTextContent('3')
    expect(campana).toHaveAttribute('href', '/notificaciones')
  })

  it('con 12 muestra "9+" y el nombre accesible conserva 12', async () => {
    notificacionesService.noLeidas.mockResolvedValue(12)
    renderAcciones()
    const campana = await screen.findByRole('link', { name: 'Notificaciones, 12 sin leer' })
    expect(campana).toHaveTextContent('9+')
  })

  it('con 1 usa el singular', async () => {
    notificacionesService.noLeidas.mockResolvedValue(1)
    renderAcciones()
    expect(await screen.findByRole('link', { name: 'Notificaciones, 1 sin leer' })).toBeInTheDocument()
  })

  it('hay una sola campana', async () => {
    renderAcciones()
    await screen.findByRole('link', { name: /Notificaciones/ })
    expect(screen.getAllByRole('link', { name: /Notificaciones/ })).toHaveLength(1)
  })
})
