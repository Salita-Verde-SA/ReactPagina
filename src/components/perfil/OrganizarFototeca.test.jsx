import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: {
    ordenarAlbumes: vi.fn(),
    ordenarFotos: vi.fn(),
    albumPropio: vi.fn(),
    cambiarLeyenda: vi.fn(),
    editarAlbum: vi.fn(),
    moverFoto: vi.fn(),
    borrar: vi.fn(),
    urlFoto: (f) => f.url,
  },
}))

import { FototecaService } from '../../services/fototecaService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import OrganizarFototeca from './OrganizarFototeca'

const foto = (id, leyenda = null) => ({ id, url: `/f/${id}`, ancho: 4, alto: 5, leyenda })
const ALBUMES = [
  { id: 'p', titulo: 'Primero', cantidad: 3, portada: foto('f1') },
  { id: 'q', titulo: 'Segundo', cantidad: 1, portada: foto('g1') },
  { id: 'r', titulo: 'Tercero', cantidad: 0, portada: null },
]
const DETALLE_P = { id: 'p', titulo: 'Primero', portada: foto('f1'), fotos: [foto('f1', 'La previa'), foto('f2'), foto('f3', 'Cierre')] }

function renderHoja(props = {}) {
  const onCerrar = vi.fn()
  const onCambio = vi.fn()
  render(
    <ToastProvider>
      <ConfirmarProvider>
        <OrganizarFototeca albumes={ALBUMES} onCerrar={onCerrar} onCambio={onCambio} {...props} />
      </ConfirmarProvider>
    </ToastProvider>
  )
  return { onCerrar, onCambio }
}

const nombresAlbumes = () => [...document.querySelectorAll('.perfil-organizar-albumes__nombre')].map((n) => n.textContent)

beforeEach(() => {
  FototecaService.ordenarAlbumes.mockReset().mockResolvedValue({})
  FototecaService.ordenarFotos.mockReset().mockResolvedValue({})
  FototecaService.albumPropio.mockReset().mockResolvedValue(DETALLE_P)
  FototecaService.cambiarLeyenda.mockReset().mockResolvedValue({})
  FototecaService.editarAlbum.mockReset().mockResolvedValue({})
  FototecaService.moverFoto.mockReset().mockResolvedValue({})
  FototecaService.borrar.mockReset().mockResolvedValue(null)
})

describe('OrganizarFototeca (álbumes)', () => {
  it('lista los álbumes en su orden con cantidad, manija y un único botón primario', () => {
    renderHoja()
    expect(screen.getByRole('dialog', { name: 'Organizar Fototeca' })).toBeInTheDocument()
    expect(nombresAlbumes()).toEqual(['Primero', 'Segundo', 'Tercero'])
    expect(screen.getByRole('button', { name: 'Reordenar el álbum Primero' })).toBeEnabled()
    expect(screen.getByText('3 fotos')).toBeInTheDocument()
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /^Organizar las 0 fotos/ })).toBeNull()
  })

  it('la manija reordena con el teclado y anuncia la posición', async () => {
    renderHoja()
    screen.getByRole('button', { name: 'Reordenar el álbum Primero' }).focus()
    await userEvent.keyboard(' {ArrowDown} ')
    expect(nombresAlbumes()).toEqual(['Segundo', 'Primero', 'Tercero'])
    expect(screen.getAllByRole('status').map((s) => s.textContent).join(' ')).toContain('Soltado en la posición 2 de 3')
  })

  it('arrastrar la manija con el puntero reordena los álbumes', () => {
    renderHoja()
    const filas = [...document.querySelectorAll('.perfil-organizar-albumes__fila')]
    filas.forEach((li, i) => {
      li.getBoundingClientRect = () => ({ top: i * 60, bottom: i * 60 + 60, height: 60, left: 0, right: 300, width: 300, x: 0, y: i * 60 })
    })
    const asa = screen.getByRole('button', { name: 'Reordenar el álbum Tercero' })
    asa.setPointerCapture = vi.fn()
    fireEvent.pointerDown(asa, { pointerId: 2, pointerType: 'touch', clientX: 5, clientY: 150 })
    fireEvent.pointerMove(asa, { pointerId: 2, pointerType: 'touch', clientX: 5, clientY: 20 })
    fireEvent.pointerUp(asa, { pointerId: 2, pointerType: 'touch' })
    expect(nombresAlbumes()).toEqual(['Tercero', 'Primero', 'Segundo'])
  })

  it('"Guardar orden" envía la lista completa de álbumes una sola vez, avisa y cierra', async () => {
    const { onCerrar, onCambio } = renderHoja()
    screen.getByRole('button', { name: 'Reordenar el álbum Primero' }).focus()
    await userEvent.keyboard(' {ArrowDown} ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.ordenarAlbumes).toHaveBeenCalledTimes(1)
    expect(FototecaService.ordenarAlbumes).toHaveBeenCalledWith(['q', 'p', 'r'])
    expect(FototecaService.ordenarFotos).not.toHaveBeenCalled()
    expect(onCambio).toHaveBeenCalled()
  })

  it('sin cambios no manda ningún orden', async () => {
    const { onCerrar } = renderHoja()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.ordenarAlbumes).not.toHaveBeenCalled()
    expect(FototecaService.ordenarFotos).not.toHaveBeenCalled()
  })

  it('si guardar falla muestra el error y no cierra', async () => {
    FototecaService.ordenarAlbumes.mockRejectedValue(new Error('boom'))
    const { onCerrar } = renderHoja()
    screen.getByRole('button', { name: 'Reordenar el álbum Primero' }).focus()
    await userEvent.keyboard(' {ArrowDown} ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    expect(await screen.findByText('boom')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
  })
})

describe('OrganizarFototeca (fotos de un álbum)', () => {
  const abrirPrimero = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Organizar las 3 fotos de Primero' }))
    return screen.findByRole('list', { name: 'Fotos de Primero' })
  }
  const leyendas = (lista) => within(lista).getAllByRole('textbox').map((t) => t.value)

  it('al abrir un álbum lista sus fotos con leyenda, manija, portada, mover y eliminar', async () => {
    renderHoja()
    const lista = await abrirPrimero()
    expect(FototecaService.albumPropio).toHaveBeenCalledWith('p')
    expect(leyendas(lista)).toEqual(['La previa', '', 'Cierre'])
    expect(within(lista).getByRole('button', { name: 'Reordenar foto 1' })).toBeEnabled()
    expect(within(lista).getByText('Portada')).toBeInTheDocument()
    expect(within(lista).getByRole('button', { name: 'Usar la foto 2 como portada' })).toBeInTheDocument()
    expect(within(lista).getByRole('button', { name: 'Mover la foto 2 a otro álbum' })).toBeInTheDocument()
    expect(within(lista).getByRole('button', { name: 'Eliminar foto 2' })).toBeInTheDocument()
  })

  it('reordenar fotos manda solo el orden de ese álbum al guardar', async () => {
    const { onCerrar } = renderHoja()
    const lista = await abrirPrimero()
    within(lista).getByRole('button', { name: 'Reordenar foto 1' }).focus()
    await userEvent.keyboard(' {ArrowDown} ')
    expect(leyendas(lista)).toEqual(['', 'La previa', 'Cierre'])
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.ordenarFotos).toHaveBeenCalledWith('p', ['f2', 'f1', 'f3'])
    expect(FototecaService.ordenarAlbumes).not.toHaveBeenCalled()
  })

  it('volver al orden original no manda nada', async () => {
    const { onCerrar } = renderHoja()
    const lista = await abrirPrimero()
    const asa = within(lista).getByRole('button', { name: 'Reordenar foto 1' })
    asa.focus()
    await userEvent.keyboard(' {ArrowDown} ')
    within(lista).getByRole('button', { name: 'Reordenar foto 2' }).focus()
    await userEvent.keyboard(' {ArrowUp} ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar orden' }))
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(FototecaService.ordenarFotos).not.toHaveBeenCalled()
  })

  it('"Usar como portada" cambia la portada del álbum al instante', async () => {
    const { onCambio } = renderHoja()
    const lista = await abrirPrimero()
    await userEvent.click(within(lista).getByRole('button', { name: 'Usar la foto 3 como portada' }))
    await waitFor(() => expect(FototecaService.editarAlbum).toHaveBeenCalledWith('p', { portadaFotoId: 'f3' }))
    expect(onCambio).toHaveBeenCalled()
    expect(await within(lista).findByRole('button', { name: 'Usar la foto 1 como portada' })).toBeInTheDocument()
  })

  it('edita la leyenda al salir del campo, solo si cambió', async () => {
    renderHoja()
    const lista = await abrirPrimero()
    const campo = within(lista).getByRole('textbox', { name: 'Leyenda de la foto 2' })
    expect(campo).toHaveAttribute('maxlength', '140')
    await userEvent.click(campo)
    await userEvent.tab()
    expect(FototecaService.cambiarLeyenda).not.toHaveBeenCalled()
    await userEvent.type(campo, 'Nueva')
    await userEvent.tab()
    await waitFor(() => expect(FototecaService.cambiarLeyenda).toHaveBeenCalledWith('f2', 'Nueva'))
  })

  it('eliminar pide confirmación: cancelar no llama al servidor y confirmar quita la foto', async () => {
    renderHoja()
    const lista = await abrirPrimero()
    await userEvent.click(within(lista).getByRole('button', { name: 'Eliminar foto 2' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(FototecaService.borrar).not.toHaveBeenCalled()
    expect(leyendas(lista)).toHaveLength(3)
    await userEvent.click(within(lista).getByRole('button', { name: 'Eliminar foto 2' }))
    const confirmar = await screen.findAllByRole('button', { name: 'Eliminar' })
    await userEvent.click(confirmar[confirmar.length - 1])
    await waitFor(() => expect(FototecaService.borrar).toHaveBeenCalledWith('f2'))
    await waitFor(() => expect(leyendas(lista)).toHaveLength(2))
  })

  it('"Mover a otro álbum" abre la hoja de destinos y al mover saca la foto de la lista', async () => {
    const { onCambio } = renderHoja()
    const lista = await abrirPrimero()
    await userEvent.click(within(lista).getByRole('button', { name: 'Mover la foto 2 a otro álbum' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Mover al álbum Segundo' }))
    await waitFor(() => expect(FototecaService.moverFoto).toHaveBeenCalledWith('f2', 'q'))
    await waitFor(() => expect(leyendas(lista)).toEqual(['La previa', 'Cierre']))
    expect(onCambio).toHaveBeenCalled()
  })

  it('con albumInicial abre directo las fotos de ese álbum', async () => {
    renderHoja({ albumInicial: 'p' })
    expect(await screen.findByRole('list', { name: 'Fotos de Primero' })).toBeInTheDocument()
  })
})
