import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const motivos = vi.fn()
vi.mock('../../services/personalizacionService', () => ({ PersonalizacionService: { motivos: (...a) => motivos(...a) } }))

import HojaPorQue from './HojaPorQue'

const renderHoja = (onCerrar = vi.fn()) =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HojaPorQue eventoId="e1" onCerrar={onCerrar} />} />
        <Route path="/configuracion/personalizacion" element={<p>Pantalla de personalización</p>} />
      </Routes>
    </MemoryRouter>
  )

describe('HojaPorQue', () => {
  beforeEach(() => motivos.mockReset())

  it('lista los motivos del servidor', async () => {
    motivos.mockResolvedValue({
      motivos: [
        { codigo: 'LUGAR_SEGUIDO', texto: 'Porque seguís a Rayuela' },
        { codigo: 'BUSQUEDA', texto: 'Porque buscaste techno' },
      ],
    })
    renderHoja()
    expect(await screen.findByText('Porque seguís a Rayuela')).toBeInTheDocument()
    expect(screen.getByText('Porque buscaste techno')).toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: '¿Por qué veo esto?' })).toBeInTheDocument()
    expect(motivos).toHaveBeenCalledWith('e1', expect.objectContaining({ signal: expect.anything() }))
  })

  it('sin motivos explica que se ordena por fecha y popularidad', async () => {
    motivos.mockResolvedValue({ motivos: [] })
    renderHoja()
    expect(await screen.findByText('Lo ordenamos por fecha y popularidad en tu zona.')).toBeInTheDocument()
  })

  it('si falla muestra un error simple y deja reintentar', async () => {
    motivos.mockRejectedValueOnce(new Error('500')).mockResolvedValueOnce({ motivos: [{ texto: 'Hoy' }] })
    const user = userEvent.setup()
    renderHoja()
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los motivos. Probá de nuevo.')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Hoy')).toBeInTheDocument()
  })

  it('enlaza a la configuración de personalización', async () => {
    motivos.mockResolvedValue({ motivos: [] })
    const user = userEvent.setup()
    renderHoja()
    await user.click(await screen.findByRole('link', { name: 'Ajustar personalización' }))
    expect(screen.getByText('Pantalla de personalización')).toBeInTheDocument()
  })

  it('Cerrar llama a onCerrar', async () => {
    motivos.mockResolvedValue({ motivos: [] })
    const onCerrar = vi.fn()
    const user = userEvent.setup()
    renderHoja(onCerrar)
    await user.click(screen.getByRole('button', { name: /Cerrar/ }))
    expect(onCerrar).toHaveBeenCalled()
  })
})
