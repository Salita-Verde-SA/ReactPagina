import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../services/gustosService', () => ({ GustosService: { obtener: vi.fn(), guardar: vi.fn() } }))

import { GustosService } from '../services/gustosService'
import { ToastProvider } from '../components/feedback/Toast'
import Gustos from './Gustos'

const vacios = { generos: [], tiposLugar: [], localidades: [], precioMax: null, dias: [], onboardingVisto: false }

function renderPagina(onboarding = false) {
  return render(
    <MemoryRouter initialEntries={['/gustos']}>
      <ToastProvider>
        <Routes>
          <Route path="/gustos" element={<Gustos onboarding={onboarding} />} />
          <Route path="/" element={<p>Inicio</p>} />
          <Route path="/configuracion" element={<p>Configuración</p>} />
        </Routes>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  GustosService.obtener.mockReset().mockResolvedValue(vacios)
  GustosService.guardar.mockReset().mockImplementation(async (d) => ({ ...d, onboardingVisto: true }))
})

describe('Gustos: edición', () => {
  it('carga lo guardado y marca las opciones elegidas', async () => {
    GustosService.obtener.mockResolvedValue({ ...vacios, generos: ['techno'], tiposLugar: ['BOLICHE'], localidades: ['CAPITAL'], dias: ['VIERNES'], precioMax: 10000, onboardingVisto: true })
    renderPagina()
    expect(await screen.findByRole('button', { name: 'Techno' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Rock' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Boliches' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Capital' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Viernes' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Hasta $10.000')
  })

  it('guarda con PUT lo que se eligió, con el precio como número', async () => {
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Techno' }))
    await userEvent.click(screen.getByRole('button', { name: 'Electrónica' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sábado' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(GustosService.guardar).toHaveBeenCalledTimes(1))
    expect(GustosService.guardar).toHaveBeenCalledWith({ generos: ['techno', 'electronica'], tiposLugar: [], localidades: [], precioMax: null, dias: ['SABADO'] })
    expect(await screen.findByText('Guardamos tus gustos')).toBeInTheDocument()
  })

  it('tocar de nuevo una opción la quita', async () => {
    renderPagina()
    const techno = await screen.findByRole('button', { name: 'Techno' })
    await userEvent.click(techno)
    await userEvent.click(techno)
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(GustosService.guardar).toHaveBeenCalled())
    expect(GustosService.guardar.mock.calls[0][0].generos).toEqual([])
  })

  it('muestra el error al fallar la carga y deja reintentar', async () => {
    GustosService.obtener.mockRejectedValueOnce(new Error('caído')).mockResolvedValue(vacios)
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('button', { name: 'Techno' })).toBeInTheDocument()
  })

  it('un error al guardar se avisa y conserva la selección', async () => {
    GustosService.guardar.mockRejectedValueOnce(new Error('no'))
    renderPagina()
    await userEvent.click(await screen.findByRole('button', { name: 'Techno' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText(/No pudimos guardar/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Techno' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('tiene un único h1 y vuelve a Configuración', async () => {
    renderPagina()
    await screen.findByRole('button', { name: 'Techno' })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tus gustos')
    expect(screen.getByRole('link', { name: /Volver/ })).toHaveAttribute('href', '/configuracion')
  })
})

describe('Gustos: onboarding', () => {
  it('"Ahora no" guarda una selección vacía y sigue al inicio', async () => {
    renderPagina(true)
    await userEvent.click(await screen.findByRole('button', { name: 'Ahora no' }))
    await waitFor(() => expect(GustosService.guardar).toHaveBeenCalledWith({ generos: [], tiposLugar: [], localidades: [], precioMax: null, dias: [] }))
    expect(await screen.findByText('Inicio')).toBeInTheDocument()
  })

  it('"Guardar y seguir" guarda lo elegido y va al inicio', async () => {
    renderPagina(true)
    await userEvent.click(await screen.findByRole('button', { name: 'Rock' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar y seguir' }))
    await waitFor(() => expect(GustosService.guardar).toHaveBeenCalled())
    expect(GustosService.guardar.mock.calls[0][0].generos).toEqual(['rock'])
    expect(await screen.findByText('Inicio')).toBeInTheDocument()
  })

  it('no ofrece "Volver" y explica que se puede cambiar después', async () => {
    renderPagina(true)
    await screen.findByRole('button', { name: 'Ahora no' })
    expect(screen.queryByRole('link', { name: /Volver/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Configuración/)).toBeInTheDocument()
  })
})
