import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const obtener = vi.fn()
const pausar = vi.fn()
const borrarSenales = vi.fn()
const borrarDescartes = vi.fn()
vi.mock('../services/personalizacionService', () => ({
  PersonalizacionService: {
    obtener: (...a) => obtener(...a),
    pausar: (...a) => pausar(...a),
    borrarSenales: (...a) => borrarSenales(...a),
    borrarDescartes: (...a) => borrarDescartes(...a),
  },
}))
const configurar = vi.fn()
const rastreoBloqueado = vi.fn(() => false)
vi.mock('../services/senalesService', () => ({
  senalesService: { configurar: (...a) => configurar(...a), rastreoBloqueado: () => rastreoBloqueado() },
}))

import Personalizacion from './Personalizacion'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'

const resumen = (extra = {}) => ({
  pausada: false,
  retencionDias: 120,
  senales: 14,
  descartes: 2,
  aprendido: {
    generos: ['Techno', 'Rock'],
    tiposLugar: ['BOLICHE'],
    localidades: ['MAIPU'],
    lugares: [{ id: 'l1', nombre: 'Rayuela' }],
  },
  ...extra,
})

const renderPagina = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Personalizacion />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )

describe('Personalización (Configuración)', () => {
  beforeEach(() => {
    obtener.mockReset().mockResolvedValue(resumen())
    pausar.mockReset().mockImplementation((pausada) => Promise.resolve(resumen({ pausada })))
    borrarSenales.mockReset().mockResolvedValue(undefined)
    borrarDescartes.mockReset().mockResolvedValue(undefined)
    configurar.mockReset()
    rastreoBloqueado.mockReset().mockReturnValue(false)
  })

  it('muestra el interruptor activado por defecto, la retención y los conteos', async () => {
    renderPagina()
    const interruptor = await screen.findByRole('switch', { name: 'Aprender de lo que mirás y buscás' })
    expect(interruptor).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('heading', { level: 1, name: 'Personalización' })).toBeInTheDocument()
    expect(screen.getByText(/se borra solo a los 120 días/)).toBeInTheDocument()
    expect(screen.getByText(/Guardamos 14 registros de lo que mirás y buscás y 2 eventos descartados/)).toBeInTheDocument()
  })

  it('el resumen son chips no interactivos con géneros, tipos, localidades y lugares', async () => {
    renderPagina()
    const resumenSeccion = (await screen.findByRole('heading', { name: 'Lo que aprendimos' })).closest('section')
    const items = within(resumenSeccion).getAllByRole('listitem').map((li) => li.textContent)
    expect(items).toEqual(expect.arrayContaining(['Techno', 'Rock', 'Rayuela']))
    expect(within(resumenSeccion).queryAllByRole('button')).toHaveLength(0)
  })

  it('muestra las etiquetas del catálogo y no los valores crudos', async () => {
    obtener.mockResolvedValue(resumen({ aprendido: { generos: ['cocteleria', 'vinoteca', 'cerveceria', 'raro_total'], tiposLugar: [], localidades: [], lugares: [] } }))
    renderPagina()
    expect(await screen.findByText('Coctelería')).toBeInTheDocument()
    expect(screen.getByText('Vinoteca')).toBeInTheDocument()
    expect(screen.getByText('Cervecería')).toBeInTheDocument()
    expect(screen.getByText('Raro total')).toBeInTheDocument()
    expect(screen.queryByText('cocteleria')).not.toBeInTheDocument()
  })

  it('sin nada aprendido lo dice en una frase', async () => {
    obtener.mockResolvedValue(resumen({ senales: 0, descartes: 0, aprendido: { generos: [], tiposLugar: [], localidades: [], lugares: [] } }))
    renderPagina()
    expect(await screen.findByText('Todavía no aprendimos nada. Mirá y buscá eventos y lo vas a ver acá.')).toBeInTheDocument()
  })

  it('pausar envía PATCH, actualiza el servicio de señales y explica el estado', async () => {
    const user = userEvent.setup()
    renderPagina()
    const interruptor = await screen.findByRole('switch', { name: 'Aprender de lo que mirás y buscás' })
    await user.click(interruptor)
    expect(pausar).toHaveBeenCalledWith(true)
    await waitFor(() => expect(interruptor).toHaveAttribute('aria-checked', 'false'))
    expect(configurar).toHaveBeenCalledWith({ pausada: true })
    expect(screen.getByText(/Pausado: no registramos nada nuevo/)).toBeInTheDocument()
  })

  it('reanudar vuelve a activar', async () => {
    obtener.mockResolvedValue(resumen({ pausada: true }))
    const user = userEvent.setup()
    renderPagina()
    const interruptor = await screen.findByRole('switch', { name: 'Aprender de lo que mirás y buscás' })
    expect(interruptor).toHaveAttribute('aria-checked', 'false')
    await user.click(interruptor)
    expect(pausar).toHaveBeenCalledWith(false)
    await waitFor(() => expect(interruptor).toHaveAttribute('aria-checked', 'true'))
    expect(configurar).toHaveBeenCalledWith({ pausada: false })
  })

  it('si el servidor falla al pausar vuelve atrás y avisa', async () => {
    pausar.mockRejectedValue(new Error('500'))
    const user = userEvent.setup()
    renderPagina()
    const interruptor = await screen.findByRole('switch', { name: 'Aprender de lo que mirás y buscás' })
    configurar.mockClear()
    await user.click(interruptor)
    expect(await screen.findByText('No pudimos guardar el cambio. Probá de nuevo.')).toBeInTheDocument()
    expect(interruptor).toHaveAttribute('aria-checked', 'true')
    expect(configurar).not.toHaveBeenCalled()
  })

  it('"Borrar historial" pide confirmación: cancelar no llama y confirmar borra', async () => {
    const user = userEvent.setup()
    renderPagina()
    await user.click(await screen.findByRole('button', { name: 'Borrar historial' }))
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(borrarSenales).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Borrar historial' }))
    expect(await screen.findByText('¿Borrar tu historial?')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Borrar' }))
    await waitFor(() => expect(borrarSenales).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Historial borrado.')).toBeInTheDocument()
    expect(obtener.mock.calls.length).toBeGreaterThanOrEqual(2) // recarga el resumen
  })

  it('"Restablecer No me interesa" pide confirmación', async () => {
    const user = userEvent.setup()
    renderPagina()
    await user.click(await screen.findByRole('button', { name: 'Restablecer "No me interesa"' }))
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(borrarDescartes).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Restablecer "No me interesa"' }))
    await user.click(await screen.findByRole('button', { name: 'Restablecer' }))
    await waitFor(() => expect(borrarDescartes).toHaveBeenCalledTimes(1))
  })

  it('avisa cuando el navegador pide no ser rastreado (DNT o GPC)', async () => {
    rastreoBloqueado.mockReturnValue(true)
    renderPagina()
    expect(await screen.findByText(/Tu navegador pide que no te sigamos/)).toBeInTheDocument()
  })

  it('sin DNT no muestra ese aviso', async () => {
    renderPagina()
    await screen.findByRole('switch')
    expect(screen.queryByText(/Tu navegador pide que no te sigamos/)).not.toBeInTheDocument()
  })

  it('mientras carga ya muestra el h1 y el esqueleto', () => {
    obtener.mockReturnValue(new Promise(() => {}))
    renderPagina()
    expect(screen.getByRole('heading', { level: 1, name: 'Personalización' })).toBeInTheDocument()
    expect(screen.getByLabelText('Cargando personalización…')).toBeInTheDocument()
  })

  it('si no carga muestra un error con reintento', async () => {
    obtener.mockRejectedValueOnce(new Error('')).mockResolvedValueOnce(resumen())
    const user = userEvent.setup()
    renderPagina()
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar tu personalización')
    expect(screen.getByRole('heading', { level: 1, name: 'Personalización' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('switch')).toBeInTheDocument()
  })
})
