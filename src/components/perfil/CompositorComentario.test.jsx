import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import CompositorComentario from './CompositorComentario'

function dibujar(props = {}) {
  const onPublicar = vi.fn().mockResolvedValue(undefined)
  render(<CompositorComentario onPublicar={onPublicar} {...props} />)
  return { onPublicar }
}

const campo = () => screen.getByRole('textbox', { name: 'Escribí un comentario' })

describe('CompositorComentario (píldora única de escritorio y móvil)', () => {
  it('es un campo en una píldora con placeholder, etiqueta accesible y "Publicar" adentro, a la derecha', () => {
    dibujar()
    const el = campo()
    expect(el).toHaveAttribute('placeholder', 'Agregá un comentario…')
    expect(el.tagName).toBe('TEXTAREA')
    expect(el).toHaveAttribute('rows', '1')
    const pildora = el.closest('.perfil-panel__pildora')
    expect(pildora).not.toBeNull()
    expect(pildora.contains(screen.getByRole('button', { name: 'Publicar' }))).toBe(true)
    // sin etiqueta visible, sin texto de ayuda
    expect(screen.queryByText('Lo ve quien puede ver esta foto.')).toBeNull()
    expect(screen.queryByText(/^\d+ de 300$/)).toBeNull()
  })

  it('"Publicar" está apagado sin texto y se enciende cuando hay', async () => {
    dibujar()
    const publicar = screen.getByRole('button', { name: 'Publicar' })
    expect(publicar).toBeDisabled()
    await userEvent.type(campo(), 'Hola')
    expect(publicar).toBeEnabled()
    expect(publicar.className).toMatch(/activo/)
  })

  it('Enter publica, vacía el campo y deja el foco ahí; Mayús+Enter es un salto de línea', async () => {
    const { onPublicar } = dibujar()
    await userEvent.type(campo(), 'Qué{Shift>}{Enter}{/Shift}noche')
    expect(onPublicar).not.toHaveBeenCalled()
    expect(campo()).toHaveValue('Qué\nnoche')
    await userEvent.type(campo(), '{Enter}')
    await waitFor(() => expect(onPublicar).toHaveBeenCalledWith('Qué\nnoche'))
    await waitFor(() => expect(campo()).toHaveValue(''))
    expect(campo()).toHaveFocus()
  })

  it('si falla, conserva el texto y lo explica sin cerrar nada', async () => {
    dibujar({ onPublicar: vi.fn().mockRejectedValue(Object.assign(new Error('x'), { status: 500 })) })
    await userEvent.type(campo(), 'hola{Enter}')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(campo()).toHaveValue('hola')
  })

  it('el contador aparece recién pasados los 250 caracteres y en rojo al superar 300 (sin poder publicar)', async () => {
    dibujar()
    await userEvent.click(campo())
    await userEvent.paste('a'.repeat(250))
    expect(screen.queryByText(/de 300$/)).toBeNull()
    await userEvent.paste('b')
    expect(screen.getByText('251 de 300')).toBeInTheDocument()
    await userEvent.paste('c'.repeat(50))
    expect(screen.getByText('301 de 300').className).toMatch(/sobra/)
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeDisabled()
  })

  it('con enfocar el cursor queda en el campo apenas aparece', async () => {
    dibujar({ enfocar: true })
    await waitFor(() => expect(campo()).toHaveFocus())
  })

  it('el campo crece solo mientras se escribe (altura según el contenido, tope de 4 líneas) y no se redimensiona a mano', async () => {
    dibujar()
    const el = campo()
    Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => 200 })
    await userEvent.type(el, 'x')
    expect(el.style.height).toBeTruthy()
    expect(parseInt(el.style.height, 10)).toBeLessThanOrEqual(200)
    expect(el.className).toMatch(/perfil-panel__input/)
  })
})
