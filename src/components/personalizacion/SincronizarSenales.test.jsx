import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'

let autenticadoActual = false
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ autenticado: autenticadoActual }) }))

const obtener = vi.fn()
vi.mock('../../services/personalizacionService', () => ({ PersonalizacionService: { obtener: (...a) => obtener(...a) } }))

const configurar = vi.fn()
const iniciar = vi.fn()
const detener = vi.fn()
vi.mock('../../services/senalesService', () => ({
  senalesService: { configurar: (...a) => configurar(...a), iniciar: () => iniciar(), detener: () => detener() },
}))

import SincronizarSenales from './SincronizarSenales'

describe('SincronizarSenales', () => {
  beforeEach(() => {
    autenticadoActual = false
    obtener.mockReset().mockResolvedValue({ pausada: false })
    configurar.mockReset()
    iniciar.mockReset()
    detener.mockReset()
  })

  it('arranca el servicio y sin sesión lo deja sin sesión y sin pedir nada', () => {
    const { container } = render(<SincronizarSenales />)
    expect(container).toBeEmptyDOMElement()
    expect(iniciar).toHaveBeenCalledTimes(1)
    expect(configurar).toHaveBeenCalledWith({ haySesion: false, pausada: false })
    expect(obtener).not.toHaveBeenCalled()
  })

  it('con sesión pide la personalización y adopta la pausa del servidor', async () => {
    autenticadoActual = true
    obtener.mockResolvedValue({ pausada: true })
    render(<SincronizarSenales />)
    expect(configurar).toHaveBeenCalledWith({ haySesion: true, pausada: false })
    await waitFor(() => expect(configurar).toHaveBeenLastCalledWith({ haySesion: true, pausada: true }))
  })

  it('si no puede consultar la pausa sigue activo (el servidor la aplica igual)', async () => {
    autenticadoActual = true
    obtener.mockRejectedValue(new Error('500'))
    render(<SincronizarSenales />)
    await waitFor(() => expect(obtener).toHaveBeenCalled())
    expect(configurar).not.toHaveBeenCalledWith({ haySesion: true, pausada: true })
  })

  it('al desmontar detiene el servicio', () => {
    const { unmount } = render(<SincronizarSenales />)
    unmount()
    expect(detener).toHaveBeenCalledTimes(1)
  })
})
