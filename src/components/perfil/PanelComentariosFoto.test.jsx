import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { comentarios: vi.fn(), comentar: vi.fn(), borrarComentario: vi.fn() },
}))

import { InteraccionesFotoService as S } from '../../services/interaccionesFotoService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import PanelComentariosFoto from './PanelComentariosFoto'

const autor = { nombre: 'Marta', username: 'marta', foto: null, verificado: true, propio: false }
const c = (id, texto, extra = {}) => ({
  id,
  texto,
  creado: '2026-11-30T12:00:00Z',
  autor: { id: 'a', username: 'ana', nombre: 'Ana', fotoPerfil: '', verificado: false },
  propio: false,
  puedeBorrar: false,
  ...extra,
})

function dibujar(props = {}) {
  const onCerrar = vi.fn()
  const onCambio = vi.fn()
  const onNoDisponible = vi.fn()
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <PanelComentariosFoto
            duenioId="u1"
            fotoId="f1"
            autor={autor}
            leyenda="Noche en Mendoza"
            onCerrar={onCerrar}
            onCambio={onCambio}
            onNoDisponible={onNoDisponible}
            {...props}
          />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
  return { onCerrar, onCambio, onNoDisponible }
}

beforeEach(() => {
  Object.values(S).forEach((fn) => fn.mockReset())
  S.comentarios.mockResolvedValue({ contenido: [c('2', 'Segundo'), c('1', 'Primero')], siguiente: null, cerrados: false })
})

describe('PanelComentariosFoto (comentario resaltado desde una notificación)', () => {
  it('resalta el comentario del enlace con un brillo breve y lo lleva a la vista', async () => {
    const llevar = vi.fn()
    Element.prototype.scrollIntoView = llevar
    dibujar({ resaltar: '1' })
    const fila = (await screen.findByText('Primero')).closest('li')
    await waitFor(() => expect(fila).toHaveClass('perfil-panel__fila--resaltada'))
    expect(fila).toHaveAttribute('data-comentario-id', '1')
    expect(screen.getByText('Segundo').closest('li')).not.toHaveClass('perfil-panel__fila--resaltada')
    expect(llevar).toHaveBeenCalled()
  })

  it('si el comentario ya no existe abre los comentarios sin resaltar nada', async () => {
    dibujar({ resaltar: 'borrado' })
    await screen.findByText('Primero')
    expect(document.querySelector('.perfil-panel__fila--resaltada')).toBeNull()
  })

  it('si no está en la primera página pide las anteriores hasta encontrarlo', async () => {
    S.comentarios
      .mockResolvedValueOnce({ contenido: [c('9', 'Nuevo')], siguiente: 'cursor1', cerrados: false })
      .mockResolvedValueOnce({ contenido: [c('3', 'Buscado')], siguiente: null, cerrados: false })
    dibujar({ resaltar: '3' })
    const fila = (await screen.findByText('Buscado')).closest('li')
    await waitFor(() => expect(fila).toHaveClass('perfil-panel__fila--resaltada'))
    expect(S.comentarios).toHaveBeenCalledTimes(2)
  })
})

describe('PanelComentariosFoto (columna de escritorio)', () => {
  it('es un panel "Comentarios" con la cabecera de quien subió la foto y el botón de cerrar', async () => {
    const { onCerrar } = dibujar()
    const panel = screen.getByRole('complementary', { name: 'Comentarios' })
    expect(within(panel.querySelector('header')).getByText('@marta')).toBeInTheDocument()
    await userEvent.click(within(panel).getByRole('button', { name: 'Cerrar comentarios' }))
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('la descripción es el primer elemento y después van los comentarios en orden de lectura', async () => {
    dibujar()
    await screen.findByText('Segundo')
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(items[0]).toHaveTextContent('Noche en Mendoza')
    expect(items[0]).toHaveTextContent('@marta')
    expect(items[1]).toHaveTextContent('Primero')
    expect(items[2]).toHaveTextContent('Segundo')
  })

  it('sin descripción no hay primer elemento extra', async () => {
    dibujar({ leyenda: null })
    await screen.findByText('Segundo')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('cada comentario lleva @usuario en negrita, el texto como texto y el tiempo', async () => {
    S.comentarios.mockResolvedValue({ contenido: [c('1', '<b>x</b>')], siguiente: null, cerrados: false })
    dibujar({ leyenda: null })
    const fila = (await screen.findAllByRole('listitem'))[0]
    expect(within(fila).getByText('@ana').tagName).toBe('STRONG')
    expect(within(fila).getByText('<b>x</b>')).toBeInTheDocument()
    expect(fila.querySelector('b')).toBeNull()
    expect(fila.querySelector('time')).not.toBeNull()
  })

  it('al abrir, el foco va al campo para escribir', async () => {
    dibujar()
    const campo = await screen.findByRole('textbox', { name: 'Escribí un comentario' })
    await waitFor(() => expect(campo).toHaveFocus())
  })

  it('"Publicar" está apagado sin texto y se enciende (verde) cuando hay', async () => {
    dibujar()
    const publicar = await screen.findByRole('button', { name: 'Publicar' })
    expect(publicar).toBeDisabled()
    await userEvent.type(screen.getByRole('textbox', { name: 'Escribí un comentario' }), 'Hola')
    expect(publicar).toBeEnabled()
    expect(publicar.className).toMatch(/activo/)
  })

  it('publicar agrega el comentario al final, vacía el campo y avisa el cambio (+1)', async () => {
    S.comentar.mockResolvedValue(c('9', 'Qué noche', { propio: true, puedeBorrar: true }))
    const { onCambio } = dibujar()
    const campo = await screen.findByRole('textbox', { name: 'Escribí un comentario' })
    await userEvent.type(campo, 'Qué noche{Enter}')
    expect(S.comentar).toHaveBeenCalledWith('u1', 'f1', 'Qué noche')
    expect(await screen.findByText('Qué noche')).toBeInTheDocument()
    expect(campo).toHaveValue('')
    expect(onCambio).toHaveBeenCalledWith(1)
  })

  it('si falla publicar conserva el texto y lo explica', async () => {
    S.comentar.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    dibujar()
    const campo = await screen.findByRole('textbox', { name: 'Escribí un comentario' })
    await userEvent.type(campo, 'hola{Enter}')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(campo).toHaveValue('hola')
  })

  it('el "•••" ofrece Eliminar solo donde se puede borrar, pide confirmación y avisa el cambio (-1)', async () => {
    S.comentarios.mockResolvedValue({
      contenido: [c('2', 'Ajeno'), c('1', 'Mío', { propio: true, puedeBorrar: true })],
      siguiente: null,
      cerrados: false,
    })
    S.borrarComentario.mockResolvedValue(null)
    const { onCambio } = dibujar({ leyenda: null })
    await screen.findByText('Mío')
    const menus = screen.getAllByRole('button', { name: /Opciones del comentario/ })
    expect(menus).toHaveLength(1)
    await userEvent.click(menus[0])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(S.borrarComentario).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: /Opciones del comentario/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar', exact: true }))
    await waitFor(() => expect(S.borrarComentario).toHaveBeenCalledWith('u1', 'f1', '1'))
    await waitFor(() => expect(screen.queryByText('Mío')).toBeNull())
    expect(onCambio).toHaveBeenCalledWith(-1)
  })

  it('"Ver anteriores" antepone la página siguiente', async () => {
    S.comentarios.mockResolvedValueOnce({ contenido: [c('4', 'Cuarto'), c('3', 'Tercero')], siguiente: 'c3', cerrados: false })
    S.comentarios.mockResolvedValueOnce({ contenido: [c('2', 'Segundo')], siguiente: null, cerrados: false })
    dibujar({ leyenda: null })
    await userEvent.click(await screen.findByRole('button', { name: 'Ver anteriores' }))
    const items = await screen.findAllByRole('listitem')
    expect(items.map((i) => i.textContent)).toEqual([expect.stringContaining('Segundo'), expect.stringContaining('Tercero'), expect.stringContaining('Cuarto')])
  })

  it('con los comentarios cerrados no hay campo y se explica', async () => {
    S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: true })
    dibujar()
    expect(await screen.findByText('Los comentarios están cerrados')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('sin comentarios invita a escribir el primero (la descripción sigue arriba)', async () => {
    S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
    dibujar()
    expect(await screen.findByText('Todavía no hay comentarios. Escribí el primero.')).toBeInTheDocument()
  })

  it('un 404 avisa que la foto ya no está disponible', async () => {
    S.comentarios.mockRejectedValue({ status: 404 })
    const { onNoDisponible } = dibujar()
    await waitFor(() => expect(onNoDisponible).toHaveBeenCalled())
  })

  it('refleja si está abriendo o cerrando para la animación', () => {
    const { rerender } = render(<div />)
    rerender(<div />)
    dibujar({ abierta: false })
    expect(screen.getByRole('complementary', { name: 'Comentarios' })).toHaveAttribute('data-abierta', 'false')
  })
})
