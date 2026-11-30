import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: {
    salidas: vi.fn(), crearAlbum: vi.fn(), moverFoto: vi.fn(), editarAlbum: vi.fn(), albumPropio: vi.fn(),
    urlFoto: (f) => f.url,
  },
}))

import { FototecaService } from '../../services/fototecaService'
import NuevoAlbum from './NuevoAlbum'

const foto = (id) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 4, alto: 5 })
const albumes = [{ id: 'p', titulo: 'Viejo', cantidad: 3 }, { id: 'q', titulo: 'Vacío', cantidad: 0 }]

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => fn.mockReset?.())
  FototecaService.salidas.mockResolvedValue({
    contenido: [{ publicacionId: 'pub1', titulo: 'Noche de rock', fechaEvento: '2026-11-10T22:00:00', lugarNombre: 'Club', oculta: false, albumId: null }],
    pagina: 0, totalPaginas: 1,
  })
  FototecaService.albumPropio.mockResolvedValue({ id: 'p', titulo: 'Viejo', fotos: [foto('f1'), foto('f2'), foto('f3')] })
  FototecaService.crearAlbum.mockResolvedValue({ id: 'nuevo', titulo: 'Cumple' })
  FototecaService.moverFoto.mockResolvedValue({})
  FototecaService.editarAlbum.mockResolvedValue({})
})

describe('NuevoAlbum', () => {
  it('con título libre y sin fotos crea el álbum y avisa', async () => {
    const onCreado = vi.fn()
    const onCerrar = vi.fn()
    render(<NuevoAlbum albumes={albumes} onCreado={onCreado} onCerrar={onCerrar} />)
    const siguiente = screen.getByRole('button', { name: 'Siguiente' })
    expect(siguiente).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Sin salida: ponele un título'), '  Cumple ')
    await userEvent.click(siguiente)
    await screen.findByText('Sumá fotos')
    await userEvent.click(await screen.findByRole('button', { name: 'Elegir la foto 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Elegir la foto 1' })) // la desmarca
    await userEvent.click(screen.getByRole('button', { name: 'Crear álbum' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.crearAlbum).toHaveBeenCalledWith({ titulo: 'Cumple' })
    expect(FototecaService.moverFoto).not.toHaveBeenCalled()
    expect(onCreado).toHaveBeenCalledWith({ id: 'nuevo', titulo: 'Cumple' }, { entraron: 0, total: 0 }, { subir: false })
  })

  it('con una salida, fotos elegidas y portada: crea vinculado, mueve y fija la portada', async () => {
    const onCreado = vi.fn()
    render(<NuevoAlbum albumes={albumes} onCreado={onCreado} onCerrar={() => {}} />)
    await userEvent.click(await screen.findByRole('button', { name: /Noche de rock/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Elegir la foto 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Elegir la foto 3' }))
    expect(screen.getByText('2 de 30 elegidas')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Usar la foto 2 como portada' }))
    await userEvent.click(screen.getByRole('button', { name: 'Crear álbum' }))
    await waitFor(() => expect(onCreado).toHaveBeenCalled())
    expect(FototecaService.crearAlbum).toHaveBeenCalledWith({ publicacionId: 'pub1' })
    expect(FototecaService.moverFoto.mock.calls).toEqual([['f1', 'nuevo'], ['f3', 'nuevo']])
    expect(FototecaService.editarAlbum).toHaveBeenCalledWith('nuevo', { portadaFotoId: 'f3' })
    expect(onCreado.mock.calls[0][1]).toEqual({ entraron: 2, total: 2 })
  })

  it('si una foto no entra, igual crea el álbum e informa cuántas entraron', async () => {
    FototecaService.moverFoto.mockResolvedValueOnce({}).mockRejectedValueOnce(Object.assign(new Error('x'), { status: 409 }))
    const onCreado = vi.fn()
    render(<NuevoAlbum albumes={albumes} onCreado={onCreado} onCerrar={() => {}} />)
    await userEvent.click(await screen.findByRole('button', { name: /Noche de rock/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Elegir la foto 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Elegir la foto 2' }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Crear álbum' }))
    await waitFor(() => expect(onCreado).toHaveBeenCalled())
    expect(onCreado.mock.calls[0][1]).toEqual({ entraron: 1, total: 2 })
    expect(FototecaService.editarAlbum).toHaveBeenCalledWith('nuevo', { portadaFotoId: 'f1' })
  })

  it('si no se puede crear el álbum no mueve nada y muestra el error', async () => {
    FototecaService.crearAlbum.mockRejectedValue(Object.assign(new Error('Llegaste al máximo de 50 álbumes'), { status: 409 }))
    const onCerrar = vi.fn()
    render(<NuevoAlbum albumes={albumes} onCreado={() => {}} onCerrar={onCerrar} />)
    await userEvent.type(screen.getByLabelText('Sin salida: ponele un título'), 'Otro')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Elegir la foto 2' }))
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    await userEvent.click(screen.getByRole('button', { name: 'Crear álbum' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(FototecaService.moverFoto).not.toHaveBeenCalled()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('no deja elegir más fotos que el máximo del álbum', async () => {
    FototecaService.albumPropio.mockResolvedValue({ id: 'p', fotos: [foto('f1'), foto('f2'), foto('f3')] })
    render(<NuevoAlbum albumes={albumes} maximoPorAlbum={2} onCreado={() => {}} onCerrar={() => {}} />)
    await userEvent.type(screen.getByLabelText('Sin salida: ponele un título'), 'X')
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    for (const n of [1, 2, 3]) await userEvent.click(await screen.findByRole('button', { name: `Elegir la foto ${n}` }))
    expect(screen.getByText('2 de 2 elegidas')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Elegir la foto 3' })).toHaveAttribute('aria-pressed', 'false')
  })
})
