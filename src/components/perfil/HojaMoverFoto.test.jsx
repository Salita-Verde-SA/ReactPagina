import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: { moverFoto: vi.fn() },
}))

import { FototecaService } from '../../services/fototecaService'
import HojaMoverFoto from './HojaMoverFoto'

const albumes = [
  { id: 'p', titulo: 'Actual', cantidad: 5 },
  { id: 'q', titulo: 'Verano', cantidad: 12 },
  { id: 'r', titulo: 'Completo', cantidad: 30 },
]
const foto = { id: 'f1' }

beforeEach(() => {
  FototecaService.moverFoto.mockReset().mockResolvedValue({})
})

describe('HojaMoverFoto', () => {
  it('lista los otros álbumes con su lugar libre y deshabilita los llenos', () => {
    render(<HojaMoverFoto foto={foto} albumes={albumes} albumActualId="p" onCerrar={() => {}} />)
    expect(screen.queryByRole('button', { name: /Actual/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Mover al álbum Verano' })).toBeEnabled()
    expect(screen.getByText('18 lugares')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mover al álbum Completo' })).toBeDisabled()
    expect(screen.getByText('Lleno')).toBeInTheDocument()
  })

  it('al elegir mueve la foto, avisa con el álbum destino y cierra', async () => {
    const onMovida = vi.fn()
    const onCerrar = vi.fn()
    render(<HojaMoverFoto foto={foto} albumes={albumes} albumActualId="p" onMovida={onMovida} onCerrar={onCerrar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mover al álbum Verano' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.moverFoto).toHaveBeenCalledWith('f1', 'q')
    expect(onMovida).toHaveBeenCalledWith(albumes[1])
  })

  it('un 409 se explica en la hoja y no cierra', async () => {
    FototecaService.moverFoto.mockImplementation(() => Promise.reject(Object.assign(new Error('x'), { status: 409 })))
    const onCerrar = vi.fn()
    render(<HojaMoverFoto foto={foto} albumes={albumes} albumActualId="p" onCerrar={onCerrar} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mover al álbum Verano' }))
    expect(await screen.findByText('Ese álbum ya tiene 30 fotos.')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('sin otros álbumes lo dice', () => {
    render(<HojaMoverFoto foto={foto} albumes={[albumes[0]]} albumActualId="p" onCerrar={() => {}} />)
    expect(screen.getByText('No tenés otros álbumes. Creá uno primero.')).toBeInTheDocument()
  })
})
