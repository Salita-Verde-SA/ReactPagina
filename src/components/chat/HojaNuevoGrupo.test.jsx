import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

vi.mock('../../services/api', () => ({
  construirUrl: (ruta) => `/api${ruta}`,
  ApiError: class ApiError extends Error {},
}))
vi.mock('../../services/chatService', () => ({
  chatService: { candidatos: vi.fn(), crearGrupo: vi.fn(), subirFotoGrupo: vi.fn() },
}))

import { chatService } from '../../services/chatService'
import { ToastProvider } from '../feedback/Toast'
import HojaNuevoGrupo from './HojaNuevoGrupo'

const amigo = (id, nombre, username) => ({ id, nombre, apellido: 'Paz', username, fotoPerfil: '', privada: false })
const AMIGOS = [amigo('u1', 'Lucía', 'lupe'), amigo('u2', 'Juan', 'juant'), amigo('u3', 'Martina', 'martu')]
const pagina = (contenido) => ({ contenido, pagina: 0, tamanio: 30, totalElementos: contenido.length, totalPaginas: 1 })

function Ubicacion() {
  return <p data-testid="ruta">{useLocation().pathname}</p>
}

let onCerrar
const montar = () =>
  render(
    <MemoryRouter initialEntries={['/mensajes']}>
      <ToastProvider>
        <HojaNuevoGrupo onCerrar={onCerrar} />
        <Routes>
          <Route path="*" element={<Ubicacion />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  )

beforeEach(() => {
  onCerrar = vi.fn()
  chatService.candidatos.mockReset().mockResolvedValue(pagina(AMIGOS))
  chatService.crearGrupo.mockReset().mockResolvedValue({ conversacion: { id: 'g1' }, noAgregados: [] })
  chatService.subirFotoGrupo.mockReset().mockResolvedValue({})
})
afterEach(() => vi.useRealTimers())

async function elegir(user, ...nombres) {
  for (const n of nombres) await user.click(await screen.findByRole('checkbox', { name: new RegExp(n) }))
}

describe('HojaNuevoGrupo', () => {
  it('muestra los amigos como casillas accesibles en el primer paso y "Siguiente" deshabilitado sin elegidos', async () => {
    montar()
    expect(await screen.findByRole('checkbox', { name: /Lucía/ })).not.toBeChecked()
    expect(screen.getAllByRole('checkbox')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled()
  })

  it('elegir agrega un chip removible con contador y quitarlo desmarca la casilla', async () => {
    const user = userEvent.setup()
    montar()
    await elegir(user, 'Lucía', 'Juan')
    expect(screen.getByText('2 personas elegidas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar a Lucía' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Quitar a Lucía' }))
    expect(screen.queryByRole('button', { name: 'Quitar a Lucía' })).toBeNull()
    expect(screen.getByRole('checkbox', { name: /Lucía/ })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled()
  })

  it('busca con 250 ms de retardo y conserva a los elegidos entre búsquedas', async () => {
    const user = userEvent.setup()
    montar()
    await elegir(user, 'Lucía')
    chatService.candidatos.mockClear()
    chatService.candidatos.mockResolvedValue(pagina([AMIGOS[2]]))
    await user.type(screen.getByRole('searchbox', { name: 'Buscar amigos' }), 'mar')
    await waitFor(() => expect(chatService.candidatos).toHaveBeenLastCalledWith('mar', expect.objectContaining({ signal: expect.anything() }), 30))
    expect(await screen.findByRole('checkbox', { name: /Martina/ })).toBeInTheDocument()
    expect(screen.getByText('1 persona elegida')).toBeInTheDocument()
  })

  it('el tope es de 31 personas: con 31 elegidas las demás casillas se deshabilitan y avisa', async () => {
    const muchos = Array.from({ length: 33 }, (_, i) => amigo(`m${i}`, `Amigo${String(i).padStart(2, '0')}`, `a${i}`))
    chatService.candidatos.mockResolvedValue(pagina(muchos))
    montar()
    await screen.findByRole('checkbox', { name: /Amigo00/ })
    for (let i = 0; i < 31; i++) fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(`Amigo${String(i).padStart(2, '0')}`) }))
    expect(screen.getByText('31 personas elegidas')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Amigo31/ })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: /Amigo05/ })).toBeEnabled()
    expect(screen.getByText(/hasta 32 personas/)).toBeInTheDocument()
  }, 30000)

  it('sin amigos muestra el estado vacío', async () => {
    chatService.candidatos.mockResolvedValue(pagina([]))
    montar()
    expect(await screen.findByText(/Todavía no tenés amigos/)).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('en el segundo paso "Crear grupo" exige nombre; crea, navega al hilo y cierra', async () => {
    const user = userEvent.setup()
    montar()
    await elegir(user, 'Lucía', 'Juan')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    const crear = screen.getByRole('button', { name: 'Crear grupo' })
    expect(crear).toBeDisabled()
    await user.type(screen.getByLabelText('Nombre del grupo'), '   ')
    expect(crear).toBeDisabled()
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Previa')
    expect(crear).toBeEnabled()
    await user.click(crear)
    await waitFor(() => expect(chatService.crearGrupo).toHaveBeenCalledWith({ nombre: 'Previa', miembros: ['u1', 'u2'] }))
    await waitFor(() => expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes/g1'))
    expect(onCerrar).toHaveBeenCalled()
    expect(chatService.subirFotoGrupo).not.toHaveBeenCalled()
  })

  it('con foto la sube después de crear, y "Atrás" conserva a los elegidos', async () => {
    const user = userEvent.setup()
    montar()
    await elegir(user, 'Lucía')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.click(screen.getByRole('button', { name: 'Atrás' }))
    expect(screen.getByText('1 persona elegida')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Con foto')
    const archivo = new File(['x'], 'f.png', { type: 'image/png' })
    await user.upload(screen.getByLabelText(/Foto del grupo/), archivo)
    await user.click(screen.getByRole('button', { name: 'Crear grupo' }))
    await waitFor(() => expect(chatService.subirFotoGrupo).toHaveBeenCalledWith('g1', archivo))
  })

  it('si el servidor devuelve noAgregados lo avisa y abre igual el grupo', async () => {
    chatService.crearGrupo.mockResolvedValue({ conversacion: { id: 'g2' }, noAgregados: ['u2', 'u3'] })
    const user = userEvent.setup()
    montar()
    await elegir(user, 'Lucía', 'Juan', 'Martina')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Previa')
    await user.click(screen.getByRole('button', { name: 'Crear grupo' }))
    expect(await screen.findByText(/No se pudo agregar a 2/)).toBeInTheDocument()
    expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes/g2')
  })

  it('un error al crear muestra el mensaje y deja la hoja abierta', async () => {
    chatService.crearGrupo.mockRejectedValue(Object.assign(new Error('Solo podés agregar a tus amigos.'), { status: 403 }))
    const user = userEvent.setup()
    montar()
    await elegir(user, 'Lucía')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await user.type(screen.getByLabelText('Nombre del grupo'), 'Previa')
    await user.click(screen.getByRole('button', { name: 'Crear grupo' }))
    expect(await screen.findByText('Solo podés agregar a tus amigos.')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Crear grupo' })).toBeEnabled()
  })
})
