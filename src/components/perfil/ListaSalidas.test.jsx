import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: { salidas: vi.fn() },
}))

import { FototecaService } from '../../services/fototecaService'
import ListaSalidas from './ListaSalidas'

const salida = (id, extra = {}) => ({
  publicacionId: id, titulo: `Evento ${id}`, fechaEvento: '2026-11-15T22:00:00', lugarNombre: 'Club', portada: null, oculta: false, albumId: null, ...extra,
})

beforeEach(() => {
  FototecaService.salidas.mockReset()
})

describe('ListaSalidas', () => {
  it('muestra cada salida con lugar y fecha, marca las que ya tienen álbum y las ocultas', async () => {
    FototecaService.salidas.mockResolvedValue({
      contenido: [salida('a'), salida('b', { albumId: 'x' }), salida('c', { oculta: true })], pagina: 0, totalPaginas: 1,
    })
    render(<ListaSalidas onElegir={() => {}} />)
    expect(await screen.findByText('Evento a')).toBeInTheDocument()
    expect(screen.getAllByText('Club · 15 nov')).toHaveLength(3)
    expect(screen.getByText('Ya tiene álbum')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Solo vos' })).toBeInTheDocument()
    expect(FototecaService.salidas).toHaveBeenCalledWith({ page: 0, size: 12 })
  })

  it('elegir una salida entrega sus datos', async () => {
    const onElegir = vi.fn()
    FototecaService.salidas.mockResolvedValue({ contenido: [salida('a')], pagina: 0, totalPaginas: 1 })
    render(<ListaSalidas onElegir={onElegir} />)
    await userEvent.click(await screen.findByRole('button', { name: /Evento a/ }))
    expect(onElegir).toHaveBeenCalledWith(expect.objectContaining({ publicacionId: 'a' }))
  })

  it('"Ver más" pide la página siguiente y se puede excluir una salida', async () => {
    FototecaService.salidas
      .mockResolvedValueOnce({ contenido: [salida('a'), salida('b')], pagina: 0, totalPaginas: 2 })
      .mockResolvedValueOnce({ contenido: [salida('c')], pagina: 1, totalPaginas: 2 })
    render(<ListaSalidas onElegir={() => {}} excluir={['b']} />)
    expect(await screen.findByText('Evento a')).toBeInTheDocument()
    expect(screen.queryByText('Evento b')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Ver más salidas' }))
    expect(await screen.findByText('Evento c')).toBeInTheDocument()
    expect(FototecaService.salidas).toHaveBeenLastCalledWith({ page: 1, size: 12 })
  })

  it('sin salidas explica que se puede usar un título propio', async () => {
    FototecaService.salidas.mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 0 })
    render(<ListaSalidas onElegir={() => {}} />)
    expect(await screen.findByText(/propio título/)).toBeInTheDocument()
  })
})
