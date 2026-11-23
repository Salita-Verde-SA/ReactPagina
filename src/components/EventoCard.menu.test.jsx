import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const noMeInteresa = vi.fn()
const deshacerNoMeInteresa = vi.fn()
const motivos = vi.fn()
vi.mock('../services/personalizacionService', () => ({
  PersonalizacionService: {
    noMeInteresa: (...a) => noMeInteresa(...a),
    deshacerNoMeInteresa: (...a) => deshacerNoMeInteresa(...a),
    motivos: (...a) => motivos(...a),
  },
}))
vi.mock('../services/senalesService', () => ({ senalesService: { registrar: vi.fn() } }))
vi.mock('../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))

import EventoCard from './EventoCard'
import { ToastProvider } from './feedback/Toast'

const evento = { id: 'e1', titulo: 'Noche Techno', fechaEvento: '2026-12-05T22:00:00', imagenPortada: '', lugarNombre: 'Nikki Club', likes: 4 }

const renderCard = (props = {}) =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <EventoCard evento={evento} variante="horizontal" {...props} />
      </ToastProvider>
    </MemoryRouter>
  )

describe('EventoCard: más opciones', () => {
  beforeEach(() => {
    noMeInteresa.mockReset().mockResolvedValue(undefined)
    deshacerNoMeInteresa.mockReset().mockResolvedValue(undefined)
    motivos.mockReset().mockResolvedValue({ motivos: [{ codigo: 'GENERO', texto: 'Te gusta el techno' }] })
  })

  it('sin sesión no hay botón de más opciones', () => {
    renderCard()
    expect(screen.queryByRole('button', { name: 'Más opciones' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Noche Techno/ })).toBeInTheDocument()
  })

  it('con sesión el botón está fuera del enlace y abre un menú de vidrio', async () => {
    const user = userEvent.setup()
    renderCard({ conSesion: true })
    const boton = screen.getByRole('button', { name: 'Más opciones' })
    expect(boton.closest('a')).toBeNull()
    expect(boton).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(boton)
    const menu = screen.getByRole('menu', { name: 'Opciones del evento' })
    expect(menu).toHaveClass('ui-vidrio-menu')
    expect(within(menu).getByRole('menuitem', { name: 'No me interesa' })).toBeInTheDocument()
    expect(within(menu).queryByRole('menuitem', { name: '¿Por qué veo esto?' })).not.toBeInTheDocument()
  })

  it('en Recomendados el menú suma "¿Por qué veo esto?"', async () => {
    const user = userEvent.setup()
    renderCard({ conSesion: true, recomendado: true })
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    expect(screen.getByRole('menuitem', { name: '¿Por qué veo esto?' })).toBeInTheDocument()
  })

  it('Escape cierra el menú y devuelve el foco al botón', async () => {
    const user = userEvent.setup()
    renderCard({ conSesion: true })
    const boton = screen.getByRole('button', { name: 'Más opciones' })
    await user.click(boton)
    expect(screen.getByRole('menuitem', { name: 'No me interesa' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(boton).toHaveFocus()
  })

  it('"No me interesa" retira la tarjeta al instante y ofrece deshacer', async () => {
    const user = userEvent.setup()
    renderCard({ conSesion: true })
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    await user.click(screen.getByRole('menuitem', { name: 'No me interesa' }))
    expect(noMeInteresa).toHaveBeenCalledWith('e1')
    expect(screen.queryByRole('link', { name: /Noche Techno/ })).not.toBeInTheDocument()
    expect(await screen.findByText('Listo, no te lo vamos a mostrar.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(deshacerNoMeInteresa).toHaveBeenCalledWith('e1')
    expect(await screen.findByRole('link', { name: /Noche Techno/ })).toBeInTheDocument()
  })

  it('si el servidor falla la tarjeta reaparece y se muestra un error simple', async () => {
    noMeInteresa.mockRejectedValue(new Error('500'))
    const user = userEvent.setup()
    renderCard({ conSesion: true })
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    await user.click(screen.getByRole('menuitem', { name: 'No me interesa' }))
    expect(await screen.findByRole('link', { name: /Noche Techno/ })).toBeInTheDocument()
    expect(await screen.findByText('No pudimos guardar tu elección. Probá de nuevo.')).toBeInTheDocument()
  })

  it('"¿Por qué veo esto?" abre la hoja con los motivos', async () => {
    const user = userEvent.setup()
    renderCard({ conSesion: true, recomendado: true })
    await user.click(screen.getByRole('button', { name: 'Más opciones' }))
    await user.click(screen.getByRole('menuitem', { name: '¿Por qué veo esto?' }))
    const hoja = await screen.findByRole('dialog', { name: '¿Por qué veo esto?' })
    await waitFor(() => expect(within(hoja).getByText('Te gusta el techno')).toBeInTheDocument())
    expect(motivos).toHaveBeenCalledWith('e1', expect.anything())
  })
})
