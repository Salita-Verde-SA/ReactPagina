import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/fototecaService', () => ({ FototecaService: { subir: vi.fn() } }))
vi.mock('../../services/UserService', () => ({ UserService: { privacidad: vi.fn() } }))
vi.mock('../../utils/imagenFototeca', () => ({ prepararFoto: vi.fn(async (f) => f) }))

import { FototecaService } from '../../services/fototecaService'
import { UserService } from '../../services/UserService'
import { ToastProvider } from '../feedback/Toast'
import SubirFotos from './SubirFotos'

const archivo = (nombre, tipo = 'image/jpeg') => new File(['x'], nombre, { type: tipo })

function renderHoja({ lugares = 30, onSubidas = vi.fn(), onCerrar = vi.fn() } = {}) {
  render(
    <MemoryRouter>
      <ToastProvider>
        <SubirFotos lugares={lugares} onSubidas={onSubidas} onCerrar={onCerrar} />
      </ToastProvider>
    </MemoryRouter>
  )
  return { onSubidas, onCerrar }
}

const campo = () => document.querySelector('input[type="file"]')

beforeEach(() => {
  FototecaService.subir.mockReset().mockResolvedValue({ id: 'f' })
  UserService.privacidad.mockReset().mockResolvedValue({ audienciaActividad: 'AMIGOS' })
})

describe('SubirFotos', () => {
  it('es una hoja con selección múltiple de JPG, PNG y WebP', () => {
    renderHoja()
    expect(screen.getByRole('dialog', { name: 'Agregar fotos' })).toBeInTheDocument()
    expect(campo()).toHaveAttribute('multiple')
    expect(campo()).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp')
  })

  it('avisa quiénes ven las fotos, con enlace a Privacidad', async () => {
    renderHoja()
    expect(await screen.findByText('Las ven: tus amigos.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cambiar en Privacidad' })).toHaveAttribute('href', '/configuracion/privacidad')
  })

  it('tiene un único botón primario ("Subir"), deshabilitado sin archivos', async () => {
    renderHoja()
    const subir = screen.getByRole('button', { name: 'Subir' })
    expect(subir).toBeDisabled()
    expect(subir.className).toContain('ui-boton--primario')
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.png', 'image/png')])
    expect(screen.getByRole('button', { name: 'Subir' })).toBeEnabled()
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
  })

  it('lista cada archivo con su leyenda opcional (máximo 140) y permite quitarlo', async () => {
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.png', 'image/png')])
    expect(screen.getByText('a.jpg')).toBeInTheDocument()
    const leyendas = screen.getAllByRole('textbox')
    expect(leyendas).toHaveLength(2)
    expect(leyendas[0]).toHaveAttribute('maxlength', '140')
    await userEvent.click(screen.getByRole('button', { name: 'Quitar a.jpg' }))
    expect(screen.queryByText('a.jpg')).toBeNull()
    expect(screen.getByText('b.png')).toBeInTheDocument()
  })

  it('recorta a los lugares libres y avisa', async () => {
    renderHoja({ lugares: 2 })
    expect(screen.getByText('Podés agregar 2 fotos más.')).toBeInTheDocument()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg'), archivo('c.jpg')])
    expect(screen.queryByText('c.jpg')).toBeNull()
    expect(screen.getByText('Solo entran 2: dejamos las primeras.')).toBeInTheDocument()
  })

  it('sube con barra de progreso por archivo (progressbar con aria-valuenow)', async () => {
    let avanzar
    FototecaService.subir.mockImplementation((_a, _l, { onProgreso }) => new Promise((resolver) => {
      avanzar = () => {
        onProgreso(0.4)
        return resolver({ id: 'f' })
      }
    }))
    renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    const barra = await screen.findByRole('progressbar', { name: 'Subiendo a.jpg' })
    expect(barra).toHaveAttribute('aria-valuemin', '0')
    expect(barra).toHaveAttribute('aria-valuemax', '100')
    expect(barra).toHaveAttribute('aria-valuenow', '0')
    avanzar()
  })

  it('al terminar bien: avisa, refresca y cierra', async () => {
    const { onSubidas, onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    await userEvent.type(screen.getAllByRole('textbox')[0], 'La previa')
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(onSubidas).toHaveBeenCalled()
    expect(FototecaService.subir).toHaveBeenCalledTimes(2)
    expect(FototecaService.subir.mock.calls[0][1]).toBe('La previa')
    expect(await screen.findByText('Listo, subiste tus fotos.')).toBeInTheDocument()
  })

  it('un error queda en su archivo con el motivo, no cierra y deja reintentar', async () => {
    FototecaService.subir
      .mockRejectedValueOnce(Object.assign(new Error('x'), { status: 413 }))
      .mockResolvedValueOnce({ id: 'f' })
    const { onSubidas, onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg'), archivo('b.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    expect(await screen.findByText('La foto pesa demasiado. El máximo es 5 MB.')).toBeInTheDocument()
    expect(onSubidas).toHaveBeenCalled()
    expect(onCerrar).not.toHaveBeenCalled()
    FototecaService.subir.mockResolvedValue({ id: 'f' })
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
  })

  it('Cancelar sin subir cierra la hoja', async () => {
    const { onCerrar } = renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCerrar).toHaveBeenCalled()
    expect(within(document.body).queryByRole('progressbar')).toBeNull()
  })

  it('Cancelar durante la subida aborta sin cerrar', async () => {
    let señal
    FototecaService.subir.mockImplementation((_a, _l, { signal }) => new Promise((_, rechazar) => {
      señal = signal
      signal.addEventListener('abort', () => rechazar(new DOMException('x', 'AbortError')))
    }))
    const { onCerrar } = renderHoja()
    await userEvent.upload(campo(), [archivo('a.jpg')])
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await screen.findByRole('progressbar')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(señal.aborted).toBe(true))
    expect(onCerrar).not.toHaveBeenCalled()
  })
})
