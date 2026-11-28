import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'

vi.mock('../services/api', () => ({
  apiFetch: vi.fn(),
  construirUrl: (ruta) => `/api${ruta}`,
}))
vi.mock('../services/lugaresService', () => ({
  obtenerLugar: vi.fn(),
  proximosEventosDeLugar: vi.fn(),
  amigosEnLugar: vi.fn(),
  relacionLugar: vi.fn(),
  seguirLugar: vi.fn(),
  dejarDeSeguirLugar: vi.fn(),
}))
vi.mock('../services/chatService', () => ({
  chatService: { listar: vi.fn(), candidatos: vi.fn(), compartirLugar: vi.fn() },
}))
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ autenticado: false, usuario: null }) }))

import { obtenerLugar, proximosEventosDeLugar } from '../services/lugaresService'
import { ToastProvider } from '../components/feedback/Toast'
import PaginaLugar from './PaginaLugar'

const lugar = {
  id: 'l1', nombre: 'Club Uno', localidad: 'GODOY_CRUZ', tipo: 'BOLICHE', verificado: true,
  logo: '/img/Lugares/Queen.jpg', fotos: [], horarios: [],
}

function renderLugar() {
  return render(
    <MemoryRouter initialEntries={['/lugar/l1']}>
      <ToastProvider>
        <Routes>
          <Route path="/lugar/:id" element={<PaginaLugar />} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  obtenerLugar.mockReset().mockResolvedValue(lugar)
  proximosEventosDeLugar.mockReset().mockResolvedValue({ contenido: [], pagina: 0, tamanio: 12, totalElementos: 0, totalPaginas: 0 })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue() } })
})

describe('PaginaLugar: compartir', () => {
  it('"Compartir lugar" abre la hoja con el lugar en vez de copiar el enlace directo', async () => {
    renderLugar()
    await userEvent.click(await screen.findByRole('button', { name: 'Compartir lugar' }))
    expect(await screen.findByRole('dialog', { name: 'Compartir este lugar' })).toBeInTheDocument()
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox', { name: 'Enlace del lugar' })).toHaveValue(`${window.location.origin}/lugar/l1`)
  })

  it('Escape cierra la hoja y el foco vuelve al botón que la abrió', async () => {
    renderLugar()
    const boton = await screen.findByRole('button', { name: 'Compartir lugar' })
    await userEvent.click(boton)
    await screen.findByRole('dialog', { name: 'Compartir este lugar' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(boton).toHaveFocus()
  })
})
