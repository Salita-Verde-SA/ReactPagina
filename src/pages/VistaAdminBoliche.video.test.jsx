import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../services/eventosService', () => ({ misEventos: vi.fn(), eliminarEvento: vi.fn() }))
vi.mock('../services/lugaresService', () => ({
  misLugares: vi.fn(), crearLugar: vi.fn(), subirComprobanteLugar: vi.fn(), subirVideoLugar: vi.fn(), borrarVideoLugar: vi.fn(),
}))
vi.mock('../context/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})
vi.mock('../utils/video', async (importOriginal) => ({ ...(await importOriginal()), leerDuracionVideo: vi.fn().mockResolvedValue(10) }))

import { misEventos } from '../services/eventosService'
import { misLugares, subirVideoLugar } from '../services/lugaresService'
import { useAuth } from '../context/AuthContext'
import { ModalContext } from '../context/ModalContext'
import VistaAdminBoliche from './VistaAdminBoliche'

const lugares = [
  { id: 'l1', nombre: 'Club Uno', direccion: 'Av. San Martín 1234', tipo: 'BOLICHE', verificado: true, logo: '/img/a.jpg', video: null },
  { id: 'l2', nombre: 'Bar Dos', direccion: 'Calle 9', tipo: 'BAR', verificado: false, logo: '/img/b.jpg', video: { version: 'abc123def456' } },
]

beforeEach(() => {
  useAuth.mockReturnValue({ usuario: { id: 'u1', localidad: 'CAPITAL', roles: ['USER', 'GERENTE'] } })
  misEventos.mockReset().mockResolvedValue({ contenido: [], pagina: 0, tamanio: 50, totalElementos: 0, totalPaginas: 0 })
  misLugares.mockReset().mockResolvedValue(lugares)
  subirVideoLugar.mockReset()
})

describe('VistaAdminBoliche: video del lugar', () => {
  it('cada lugar propio tiene su fila de video; "Quitar" solo donde ya hay uno', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}><VistaAdminBoliche /></ModalContext.Provider>
      </MemoryRouter>
    )
    await user.click(screen.getByRole('tab', { name: 'Lugares' }))
    const seccion = within(document.getElementById('section-places'))
    expect(await seccion.findByText('Club Uno')).toBeInTheDocument()
    expect(seccion.getAllByLabelText(/Video del lugar/)).toHaveLength(2)
    expect(seccion.getAllByRole('button', { name: 'Quitar video' })).toHaveLength(1)
  })

  it('al subir se actualiza el lugar en la lista (aparece "Quitar video")', async () => {
    const user = userEvent.setup()
    subirVideoLugar.mockResolvedValue({ ...lugares[0], video: { version: 'nueva1234567' } })
    render(
      <MemoryRouter>
        <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}><VistaAdminBoliche /></ModalContext.Provider>
      </MemoryRouter>
    )
    await user.click(screen.getByRole('tab', { name: 'Lugares' }))
    const seccion = within(document.getElementById('section-places'))
    await seccion.findByText('Club Uno')
    await user.upload(seccion.getAllByLabelText(/Video del lugar/)[0], new File([new Uint8Array(100)], 'v.mp4', { type: 'video/mp4' }))
    await user.click((await seccion.findAllByRole('button', { name: 'Subir video' }))[0])
    await vi.waitFor(() => expect(seccion.getAllByRole('button', { name: 'Quitar video' })).toHaveLength(2))
    expect(subirVideoLugar).toHaveBeenCalledWith('l1', expect.any(File), 10)
  })
})
