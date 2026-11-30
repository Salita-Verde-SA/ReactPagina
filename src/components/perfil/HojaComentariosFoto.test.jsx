import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { comentarios: vi.fn(), comentar: vi.fn(), borrarComentario: vi.fn() },
}))
vi.mock('../../hooks/useEsMovil', () => ({ useEsMovil: vi.fn(() => true) }))
vi.mock('../../hooks/useEscritorio', () => ({ useEscritorio: vi.fn(() => false) }))

import { InteraccionesFotoService as S } from '../../services/interaccionesFotoService'
import { useEscritorio } from '../../hooks/useEscritorio'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import HojaComentariosFoto from './HojaComentariosFoto'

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
  const onNoDisponible = vi.fn()
  render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <HojaComentariosFoto duenioId="u1" fotoId="f1" onCerrar={onCerrar} onNoDisponible={onNoDisponible} {...props} />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
  return { onCerrar, onNoDisponible }
}

beforeEach(() => {
  Object.values(S).forEach((fn) => fn.mockReset())
  useEscritorio.mockReturnValue(false)
  S.comentarios.mockResolvedValue({ contenido: [c('2', 'Segundo'), c('1', 'Primero')], siguiente: null, cerrados: false })
})

describe('HojaComentariosFoto (comentario resaltado desde una notificación)', () => {
  it('resalta el comentario del enlace y lo lleva a la vista', async () => {
    const llevar = vi.fn()
    Element.prototype.scrollIntoView = llevar
    dibujar({ resaltar: '1' })
    const fila = (await screen.findByText('Primero')).closest('li')
    await waitFor(() => expect(fila).toHaveClass('perfil-comentario--resaltado'))
    expect(fila).toHaveAttribute('data-comentario-id', '1')
    expect(llevar).toHaveBeenCalled()
  })

  it('si el comentario ya no existe no resalta nada', async () => {
    dibujar({ resaltar: 'borrado' })
    await screen.findByText('Primero')
    expect(document.querySelector('.perfil-comentario--resaltado')).toBeNull()
  })
})

describe('HojaComentariosFoto', () => {
  it('es un diálogo "Comentarios" con la lista en orden de lectura y sin línea de ayuda', async () => {
    dibujar()
    expect(screen.getByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    const textos = await screen.findAllByText(/^(Primero|Segundo)$/)
    expect(textos.map((n) => n.textContent)).toEqual(['Primero', 'Segundo'])
    expect(screen.queryByText('Lo ve quien puede ver esta foto.')).toBeNull()
  })

  it('el texto se muestra como texto, sin interpretar HTML', async () => {
    S.comentarios.mockResolvedValue({ contenido: [c('1', '<b>negrita</b> <img src=x onerror=alert(1)>')], siguiente: null, cerrados: false })
    dibujar()
    expect(await screen.findByText('<b>negrita</b> <img src=x onerror=alert(1)>')).toBeInTheDocument()
    expect(document.querySelector('dialog b, [role="dialog"] b, [role="dialog"] img[src="x"]')).toBeNull()
  })

  it('el compositor es la misma píldora que en escritorio: campo de una línea, "Publicar" adentro, sin contador hasta los 250', async () => {
    dibujar()
    await screen.findByText('Primero')
    const publicar = screen.getByRole('button', { name: 'Publicar' })
    const campo = screen.getByRole('textbox', { name: 'Escribí un comentario' })
    expect(publicar).toBeDisabled()
    expect(campo.closest('.perfil-panel__pildora').contains(publicar)).toBe(true)
    expect(campo).toHaveAttribute('placeholder', 'Agregá un comentario…')
    expect(campo).toHaveAttribute('rows', '1')
    expect(screen.queryByText(/de 300$/)).toBeNull()
    await userEvent.type(campo, 'Hola')
    expect(publicar).toBeEnabled()
    expect(screen.queryByText(/de 300$/)).toBeNull()
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(0)
  })

  it('publicar agrega el comentario al final y deja el campo vacío', async () => {
    S.comentar.mockResolvedValue(c('9', 'Qué noche', { propio: true, puedeBorrar: true }))
    dibujar()
    await screen.findByText('Primero')
    const campo = screen.getByLabelText('Escribí un comentario')
    await userEvent.type(campo, 'Qué noche')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(S.comentar).toHaveBeenCalledWith('u1', 'f1', 'Qué noche')
    const textos = await screen.findAllByText(/^(Primero|Segundo|Qué noche)$/)
    expect(textos.map((n) => n.textContent)).toEqual(['Primero', 'Segundo', 'Qué noche'])
    expect(campo).toHaveValue('')
  })

  it('si falla publicar conserva el texto y explica qué hacer', async () => {
    S.comentar.mockRejectedValue(Object.assign(new Error('x'), { status: 500, message: '' }))
    dibujar()
    await screen.findByText('Primero')
    const campo = screen.getByLabelText('Escribí un comentario')
    await userEvent.type(campo, 'hola')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(campo).toHaveValue('hola')
  })

  it('"Ver anteriores" aparece mientras haya cursor y antepone la página', async () => {
    S.comentarios.mockResolvedValueOnce({ contenido: [c('4', 'Cuarto'), c('3', 'Tercero')], siguiente: 'c3', cerrados: false })
    S.comentarios.mockResolvedValueOnce({ contenido: [c('2', 'Segundo')], siguiente: null, cerrados: false })
    dibujar()
    await userEvent.click(await screen.findByRole('button', { name: 'Ver anteriores' }))
    const textos = await screen.findAllByText(/^(Segundo|Tercero|Cuarto)$/)
    expect(textos.map((n) => n.textContent)).toEqual(['Segundo', 'Tercero', 'Cuarto'])
    expect(screen.queryByRole('button', { name: 'Ver anteriores' })).toBeNull()
  })

  it('eliminar pide confirmación y, si cancela, no llama al servidor', async () => {
    S.comentarios.mockResolvedValue({ contenido: [c('1', 'Mío', { propio: true, puedeBorrar: true })], siguiente: null, cerrados: false })
    dibujar()
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar el comentario de Ana' }))
    expect(await screen.findByText('¿Eliminar este comentario?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(S.borrarComentario).not.toHaveBeenCalled()
    expect(screen.getByText('Mío')).toBeInTheDocument()
  })

  it('al confirmar elimina el comentario', async () => {
    S.comentarios.mockResolvedValue({ contenido: [c('1', 'Mío', { propio: true, puedeBorrar: true })], siguiente: null, cerrados: false })
    S.borrarComentario.mockResolvedValue(null)
    dibujar()
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar el comentario de Ana' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar', exact: true }))
    await waitFor(() => expect(S.borrarComentario).toHaveBeenCalledWith('u1', 'f1', '1'))
    await waitFor(() => expect(screen.queryByText('Mío')).toBeNull())
  })

  it('solo ofrece "Eliminar" en los comentarios que se pueden borrar', async () => {
    S.comentarios.mockResolvedValue({
      contenido: [c('2', 'Ajeno'), c('1', 'Mío', { propio: true, puedeBorrar: true })],
      siguiente: null,
      cerrados: false,
    })
    dibujar()
    await screen.findByText('Mío')
    expect(screen.getAllByRole('button', { name: /Eliminar el comentario/ })).toHaveLength(1)
  })

  it('con los comentarios cerrados no hay compositor y se explica', async () => {
    S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: true })
    dibujar()
    expect(await screen.findByText('Los comentarios están cerrados')).toBeInTheDocument()
    expect(screen.queryByLabelText('Escribí un comentario')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Publicar' })).toBeNull()
  })

  it('sin comentarios invita a escribir el primero', async () => {
    S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
    dibujar()
    expect(await screen.findByText('Todavía no hay comentarios. Escribí el primero.')).toBeInTheDocument()
  })

  it('Escape cierra la hoja', async () => {
    const { onCerrar } = dibujar()
    await screen.findByText('Primero')
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('un 404 al cargar avisa que la foto ya no está disponible', async () => {
    S.comentarios.mockRejectedValue({ status: 404 })
    const { onNoDisponible } = dibujar()
    await waitFor(() => expect(onNoDisponible).toHaveBeenCalled())
  })

  it('desde 1024 px es un panel lateral', async () => {
    useEscritorio.mockReturnValue(true)
    dibujar()
    await screen.findByText('Primero')
    expect(document.querySelector('.ui-hoja--lateral')).not.toBeNull()
  })

  it('error de carga con reintento', async () => {
    S.comentarios.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    dibujar()
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('Primero')).toBeInTheDocument()
  })
})
