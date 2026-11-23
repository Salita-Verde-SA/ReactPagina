import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: {
    guardarOrden: vi.fn(),
    cambiarLeyenda: vi.fn(),
    borrar: vi.fn(),
    urlFoto: (f) => f.url,
  },
}))

import { FototecaService } from '../../services/fototecaService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import OrganizarFototeca from './OrganizarFototeca'

const foto = (id, leyenda = null) => ({ id, url: `/f/${id}`, ancho: 4, alto: 3, leyenda })
const FOTOS = [foto('a', 'La previa'), foto('b'), foto('c', 'Cierre')]

function renderHoja({ fotos = FOTOS } = {}) {
  const onCerrar = vi.fn()
  const onCambio = vi.fn()
  render(
    <ToastProvider>
      <ConfirmarProvider>
        <OrganizarFototeca fotos={fotos} onCerrar={onCerrar} onCambio={onCambio} />
      </ConfirmarProvider>
    </ToastProvider>
  )
  return { onCerrar, onCambio }
}

const filas = () => screen.getAllByRole('listitem')
const leyendasEnOrden = () => filas().map((li) => within(li).getByRole('textbox').value)

beforeEach(() => {
  FototecaService.guardarOrden.mockReset().mockResolvedValue({})
  FototecaService.cambiarLeyenda.mockReset().mockResolvedValue({})
  FototecaService.borrar.mockReset().mockResolvedValue(null)
})

describe('OrganizarFototeca', () => {
  it('lista una fila por foto, en orden, con miniatura, leyenda y botones etiquetados', () => {
    renderHoja()
    expect(screen.getByRole('dialog', { name: 'Organizar fotos' })).toBeInTheDocument()
    expect(filas()).toHaveLength(3)
    expect(leyendasEnOrden()).toEqual(['La previa', '', 'Cierre'])
    expect(screen.getByRole('button', { name: 'Subir foto 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar foto 3' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar foto 1' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Eliminar foto 2' })).toBeInTheDocument()
  })

  it('bajar y subir reordenan, anuncian la posición en la región aria-live y conservan el foco', async () => {
    renderHoja()
    const bajar = screen.getByRole('button', { name: 'Bajar foto 1' })
    bajar.focus()
    await userEvent.click(bajar)
    expect(leyendasEnOrden()).toEqual(['', 'La previa', 'Cierre'])
    expect(screen.getByRole('status')).toHaveTextContent('Foto 2 de 3')
    expect(screen.getByRole('button', { name: 'Bajar foto 2' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Subir foto 3' }))
    expect(leyendasEnOrden()).toEqual(['', 'Cierre', 'La previa'])
  })

  it('en los bordes los botones no hacen nada (y el foco pasa al opuesto)', async () => {
    renderHoja()
    const bajar = screen.getByRole('button', { name: 'Bajar foto 2' })
    await userEvent.click(bajar)
    // la foto b quedó última: "Bajar" deshabilitado y el foco en "Subir"
    expect(screen.getByRole('button', { name: 'Bajar foto 3' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Subir foto 3' })).toHaveFocus()
  })

  it('"Guardar orden" envía la lista completa de ids una sola vez, avisa y cierra', async () => {
    const { onCerrar, onCambio } = renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Bajar foto 1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Subir foto 3' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.guardarOrden).toHaveBeenCalledTimes(1)
    expect(FototecaService.guardarOrden).toHaveBeenCalledWith(['b', 'c', 'a'])
    expect(onCambio).toHaveBeenCalled()
    expect(await screen.findByText('Listo, tus fotos quedaron ordenadas.')).toBeInTheDocument()
  })

  it('tiene un único botón primario', () => {
    renderHoja()
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
  })

  it('si guardar el orden falla, muestra el error y no cierra', async () => {
    FototecaService.guardarOrden.mockRejectedValue(new Error('boom'))
    const { onCerrar } = renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    expect(await screen.findByText('boom')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('edita la leyenda y la guarda al salir del campo, solo si cambió', async () => {
    renderHoja()
    const campo = screen.getByRole('textbox', { name: 'Leyenda de la foto 2' })
    expect(campo).toHaveAttribute('maxlength', '140')
    await userEvent.click(campo)
    await userEvent.tab()
    expect(FototecaService.cambiarLeyenda).not.toHaveBeenCalled()
    await userEvent.type(campo, 'Nueva')
    await userEvent.tab()
    await waitFor(() => expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('b', 'Nueva'))
  })

  it('una leyenda vaciada se guarda como null', async () => {
    renderHoja()
    const campo = screen.getByRole('textbox', { name: 'Leyenda de la foto 1' })
    await userEvent.clear(campo)
    await userEvent.tab()
    await waitFor(() => expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('a', null))
  })

  it('eliminar pide confirmación: cancelar no llama al servidor', async () => {
    renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar foto 2' }))
    expect(await screen.findByText('¿Eliminar esta foto?')).toBeInTheDocument()
    expect(screen.getByText('No se puede deshacer.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(FototecaService.borrar).not.toHaveBeenCalled()
    expect(filas()).toHaveLength(3)
  })

  it('confirmar elimina la foto en el servidor, la saca de la lista y refresca', async () => {
    const { onCambio } = renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar foto 2' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(FototecaService.borrar).toHaveBeenCalledWith('b'))
    await waitFor(() => expect(filas()).toHaveLength(2))
    expect(leyendasEnOrden()).toEqual(['La previa', 'Cierre'])
    expect(onCambio).toHaveBeenCalled()
  })
})
