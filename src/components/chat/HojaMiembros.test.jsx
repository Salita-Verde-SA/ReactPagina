import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}`, ApiError: class ApiError extends Error {} }))
vi.mock('../../services/chatService', () => ({
  chatService: {
    miembros: vi.fn(),
    quitarMiembro: vi.fn(),
    cambiarAdmin: vi.fn(),
    salir: vi.fn(),
    candidatosDeGrupo: vi.fn(),
    agregarMiembros: vi.fn(),
    editarGrupo: vi.fn(),
    subirFotoGrupo: vi.fn(),
    quitarFotoGrupo: vi.fn(),
  },
}))

import { chatService } from '../../services/chatService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import HojaMiembros from './HojaMiembros'

const tarjeta = (id, nombre) => ({ id, username: nombre.toLowerCase(), nombre, apellido: '', fotoPerfil: '', privada: false })
const fila = (id, nombre, admin = false, soyYo = false) => ({ usuario: tarjeta(id, nombre), admin, soyYo })
const MIEMBROS = [fila('yo', 'Yo', false, true), fila('a', 'Ana', true), fila('b', 'Beto')]
const conversacion = (soyAdmin) => ({
  id: 'g1',
  grupo: { nombre: 'Previa', tieneFoto: true, fotoVersion: 'v1', cantidadMiembros: 3, avatares: [], soyAdmin },
})

function Ruta() {
  return <p data-testid="ruta">{useLocation().pathname}</p>
}

let onCerrar
const montar = (soyAdmin = false) =>
  render(
    <MemoryRouter initialEntries={['/mensajes/g1']}>
      <ToastProvider>
        <ConfirmarProvider>
          <HojaMiembros conversacion={conversacion(soyAdmin)} onCerrar={onCerrar} />
          <Routes>
            <Route path="*" element={<Ruta />} />
          </Routes>
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )

beforeEach(() => {
  onCerrar = vi.fn()
  for (const f of Object.values(chatService)) f.mockReset().mockResolvedValue({})
  chatService.miembros.mockResolvedValue(MIEMBROS)
  chatService.candidatosDeGrupo.mockResolvedValue({ contenido: [] })
})

const confirmarDialogo = async (user, texto) => {
  const dialogo = await screen.findByRole('dialog', { name: /^¿/ })
  await user.click(within(dialogo).getByRole('button', { name: texto }))
}

describe('HojaMiembros', () => {
  it('lista a los miembros con el visor primero como "Vos" y la insignia Admin', async () => {
    montar()
    const lista = await screen.findByRole('list', { name: 'Integrantes' })
    const items = within(lista).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(within(items[0]).getByText('Vos')).toBeInTheDocument()
    expect(within(items[1]).getByText('Admin')).toBeInTheDocument()
    expect(within(items[2]).queryByText('Admin')).toBeNull()
  })

  it('un miembro común no ve acciones de administración, solo "Salir del grupo"', async () => {
    montar(false)
    await screen.findByRole('list', { name: 'Integrantes' })
    expect(screen.queryByRole('button', { name: 'Agregar personas' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Editar grupo' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Quitar del grupo/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Hacer admin|Quitar admin/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Salir del grupo' })).toBeInTheDocument()
  })

  it('un administrador ve las acciones generales y por fila (no sobre sí mismo)', async () => {
    montar(true)
    await screen.findByRole('list', { name: 'Integrantes' })
    expect(screen.getByRole('button', { name: 'Agregar personas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar grupo' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Quitar del grupo/ })).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Hacer admin: Beto' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar admin: Ana' })).toBeInTheDocument()
  })

  it('quitar pide confirmación y, confirmada, quita y recarga la lista', async () => {
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Quitar del grupo: Beto' }))
    await confirmarDialogo(user, 'Quitar')
    await waitFor(() => expect(chatService.quitarMiembro).toHaveBeenCalledWith('g1', 'b'))
    await waitFor(() => expect(chatService.miembros).toHaveBeenCalledTimes(2))
  })

  it('si se cancela la confirmación no se quita a nadie', async () => {
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Quitar del grupo: Beto' }))
    await user.click(within(await screen.findByRole('dialog', { name: /^¿/ })).getByRole('button', { name: 'Cancelar' }))
    expect(chatService.quitarMiembro).not.toHaveBeenCalled()
  })

  it('hacer admin y quitar admin llaman con el valor correcto', async () => {
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Hacer admin: Beto' }))
    await waitFor(() => expect(chatService.cambiarAdmin).toHaveBeenCalledWith('g1', 'b', true))
    await user.click(screen.getByRole('button', { name: 'Quitar admin: Ana' }))
    await waitFor(() => expect(chatService.cambiarAdmin).toHaveBeenCalledWith('g1', 'a', false))
  })

  it('salir pide confirmación, sale, vuelve a /mensajes y cierra la hoja', async () => {
    const user = userEvent.setup()
    montar(false)
    await user.click(await screen.findByRole('button', { name: 'Salir del grupo' }))
    await confirmarDialogo(user, 'Salir')
    await waitFor(() => expect(chatService.salir).toHaveBeenCalledWith('g1'))
    await waitFor(() => expect(screen.getByTestId('ruta')).toHaveTextContent('/mensajes'))
    expect(screen.getByTestId('ruta').textContent).toBe('/mensajes')
    expect(onCerrar).toHaveBeenCalled()
  })

  it('un error al quitar muestra el aviso y deja la lista', async () => {
    chatService.quitarMiembro.mockRejectedValue(Object.assign(new Error('Conversación no encontrada'), { status: 404 }))
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Quitar del grupo: Beto' }))
    await confirmarDialogo(user, 'Quitar')
    expect(await screen.findByText('Conversación no encontrada')).toBeInTheDocument()
  })

  it('agregar personas: elige candidatos, agrega y avisa', async () => {
    chatService.candidatosDeGrupo.mockResolvedValue({ contenido: [tarjeta('f', 'Fede'), tarjeta('g', 'Gaby')] })
    chatService.agregarMiembros.mockResolvedValue({ conversacion: { id: 'g1' }, noAgregados: ['g'] })
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Agregar personas' }))
    await user.click(await screen.findByRole('checkbox', { name: /Fede/ }))
    await user.click(screen.getByRole('checkbox', { name: /Gaby/ }))
    await user.click(screen.getByRole('button', { name: 'Agregar' }))
    await waitFor(() => expect(chatService.agregarMiembros).toHaveBeenCalledWith('g1', ['f', 'g']))
    expect(await screen.findByText(/No se pudo agregar a 1/)).toBeInTheDocument()
  })

  it('sin candidatos lo dice y deshabilita "Agregar"', async () => {
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Agregar personas' }))
    expect(await screen.findByText('No quedan amigos para agregar.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar' })).toBeDisabled()
  })

  it('editar grupo: renombra, y quita la foto', async () => {
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Editar grupo' }))
    const campo = screen.getByLabelText('Nombre del grupo')
    expect(campo).toHaveValue('Previa')
    await user.clear(campo)
    await user.type(campo, 'Cumple Lu')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(chatService.editarGrupo).toHaveBeenCalledWith('g1', 'Cumple Lu'))
    expect(await screen.findByRole('list', { name: 'Integrantes' })).toBeInTheDocument()
  })

  it('editar grupo: quitar la foto y "Guardar" deshabilitado sin cambios', async () => {
    const user = userEvent.setup()
    montar(true)
    await user.click(await screen.findByRole('button', { name: 'Editar grupo' }))
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Quitar foto' }))
    await waitFor(() => expect(chatService.quitarFotoGrupo).toHaveBeenCalledWith('g1'))
  })
})
