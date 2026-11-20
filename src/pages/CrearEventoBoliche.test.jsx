import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ apiFetch: vi.fn() }))
vi.mock('../App', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { apiFetch } from '../services/api'
import { ModalContext } from '../App'
import CrearEventoBoliche from './CrearEventoBoliche'

const showModal = vi.fn()

function respuestaJson(datos, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(datos) })
}

function mockApi({ me, lugares = [] }) {
  apiFetch.mockImplementation((ruta) => {
    if (ruta === '/auth/me') return respuestaJson(me)
    if (ruta.startsWith('/lugares/administrador/')) return respuestaJson(lugares)
    return respuestaJson({}, false)
  })
}

function renderPagina() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <CrearEventoBoliche />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

describe('CrearEventoBoliche: acceso por rol', () => {
  beforeEach(() => {
    apiFetch.mockReset()
    showModal.mockReset()
  })

  it('un USER ve acceso restringido y no pide lugares', async () => {
    mockApi({ me: { id: 'u1', administradorId: null, roles: ['USER'] } })
    renderPagina()

    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(showModal.mock.calls[0][0]).toBe('Acceso restringido')
    expect(apiFetch.mock.calls.some(([ruta]) => ruta.startsWith('/lugares/'))).toBe(false)
  })

  it('un ADMIN de plataforma sin GERENTE tampoco crea eventos', async () => {
    mockApi({ me: { id: 'u2', administradorId: null, roles: ['USER', 'ADMIN'] } })
    renderPagina()

    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(showModal.mock.calls[0][0]).toBe('Acceso restringido')
  })

  it('un GERENTE pide los lugares con su administradorId (no con su id de usuario)', async () => {
    mockApi({
      me: { id: 'u3', administradorId: 'adm-9', roles: ['USER', 'GERENTE'] },
      lugares: [{ id: 'l1', nombre: 'Boliche X', verificado: true }],
    })
    renderPagina()

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/lugares/administrador/adm-9', expect.anything())
    )
    expect(showModal).not.toHaveBeenCalled()
  })

  it('con el campo legacy rol: ADMIN y sin roles queda restringido', async () => {
    mockApi({ me: { id: 'u4', administradorId: 'a1', rol: 'ADMIN', admin: true } })
    renderPagina()

    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(showModal.mock.calls[0][0]).toBe('Acceso restringido')
  })
})
