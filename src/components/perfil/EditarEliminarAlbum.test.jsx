import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: { editarAlbum: vi.fn(), eliminarAlbum: vi.fn(), salidas: vi.fn() },
}))

import { FototecaService } from '../../services/fototecaService'
import EditarAlbum from './EditarAlbum'
import EliminarAlbum from './EliminarAlbum'

beforeEach(() => {
  Object.values(FototecaService).forEach((fn) => fn.mockReset())
  FototecaService.editarAlbum.mockResolvedValue({ id: 'a1' })
  FototecaService.eliminarAlbum.mockResolvedValue(undefined)
  FototecaService.salidas.mockResolvedValue({
    contenido: [{ publicacionId: 'pub2', titulo: 'Fiesta', fechaEvento: '2026-10-01T22:00:00', lugarNombre: 'Bar', oculta: false, albumId: null }],
    pagina: 0, totalPaginas: 1,
  })
})

const libre = { id: 'a1', titulo: 'Verano', salida: null, cantidad: 2 }
const vinculado = { id: 'a2', titulo: null, salida: { publicacionId: 'pub1', titulo: 'Noche de rock' }, cantidad: 1 }

describe('EditarAlbum', () => {
  it('solo envía el título cuando es lo único que cambió', async () => {
    const onGuardado = vi.fn()
    const onCerrar = vi.fn()
    render(<EditarAlbum album={libre} onGuardado={onGuardado} onCerrar={onCerrar} />)
    const campo = screen.getByLabelText('Título del álbum')
    await userEvent.clear(campo)
    await userEvent.type(campo, 'Invierno')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.editarAlbum).toHaveBeenCalledWith('a1', { titulo: 'Invierno' })
    expect(onGuardado).toHaveBeenCalled()
  })

  it('un álbum libre no se guarda sin título y sin cambios no llama al servidor', async () => {
    const onCerrar = vi.fn()
    render(<EditarAlbum album={libre} onCerrar={onCerrar} />)
    await userEvent.clear(screen.getByLabelText('Título del álbum'))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Un álbum sin salida necesita un título.')).toBeInTheDocument()
    expect(FototecaService.editarAlbum).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('Título del álbum'), 'Verano')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(FototecaService.editarAlbum).not.toHaveBeenCalled()
    expect(onCerrar).toHaveBeenCalled()
  })

  it('quitar la salida parte del nombre del evento y manda publicacionId null con el título', async () => {
    render(<EditarAlbum album={vinculado} onCerrar={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Quitar la salida' }))
    expect(screen.getByLabelText('Título del álbum')).toHaveValue('Noche de rock')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(FototecaService.editarAlbum).toHaveBeenCalled())
    expect(FototecaService.editarAlbum).toHaveBeenCalledWith('a2', { titulo: 'Noche de rock', publicacionId: null })
  })

  it('vincular a una salida manda su publicacionId y un 409 se explica', async () => {
    FototecaService.editarAlbum.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 409 }))
    render(<EditarAlbum album={libre} onCerrar={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Vincular a una salida' }))
    await userEvent.click(await screen.findByRole('button', { name: /Fiesta/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Ya tenés otro álbum de esa salida.')).toBeInTheDocument()
    expect(FototecaService.editarAlbum).toHaveBeenCalledWith('a1', { publicacionId: 'pub2' })
  })
})

describe('EliminarAlbum', () => {
  const otros = [libre, { id: 'b', titulo: 'Casi lleno', cantidad: 29 }, { id: 'c', titulo: 'Con lugar', cantidad: 5 }]

  it('un álbum vacío se elimina con una confirmación', async () => {
    const onEliminado = vi.fn()
    const onCerrar = vi.fn()
    render(<EliminarAlbum album={{ id: 'v', titulo: 'Vacío', cantidad: 0 }} albumes={otros} onEliminado={onEliminado} onCerrar={onCerrar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.eliminarAlbum).toHaveBeenCalledWith('v')
    expect(onEliminado).toHaveBeenCalled()
  })

  it('con fotos, por defecto las elimina con el álbum', async () => {
    render(<EliminarAlbum album={libre} albumes={otros} onCerrar={() => {}} />)
    expect(screen.getByText('Tiene 2 fotos. ¿Qué hacemos con ellas?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.eliminarAlbum).toHaveBeenCalled())
    expect(FototecaService.eliminarAlbum).toHaveBeenCalledWith('a1', { fotos: 'eliminar' })
  })

  it('moverlas ofrece solo los destinos donde entran todas', async () => {
    render(<EliminarAlbum album={libre} albumes={otros} onCerrar={() => {}} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Mover las fotos a otro álbum' }))
    const opciones = [...screen.getByRole('combobox', { name: 'Mover las fotos a' }).options].map((o) => o.textContent)
    expect(opciones).toEqual(['Con lugar'])
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.eliminarAlbum).toHaveBeenCalled())
    expect(FototecaService.eliminarAlbum).toHaveBeenCalledWith('a1', { fotos: 'mover', destino: 'c' })
  })

  it('un 409 se explica y no cierra', async () => {
    FototecaService.eliminarAlbum.mockRejectedValue(Object.assign(new Error('x'), { status: 409 }))
    const onCerrar = vi.fn()
    render(<EliminarAlbum album={libre} albumes={otros} onCerrar={onCerrar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText(/no entran en ese álbum/)).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })
})
