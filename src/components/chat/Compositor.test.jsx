import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Compositor from './Compositor'

const campo = () => screen.getByRole('textbox', { name: 'Escribí un mensaje' })

describe('Compositor', () => {
  it('Enter envía el texto recortado y limpia el campo', async () => {
    const onEnviar = vi.fn().mockResolvedValue({})
    render(<Compositor onEnviar={onEnviar} />)
    await userEvent.type(campo(), '  hola  {Enter}')
    expect(onEnviar).toHaveBeenCalledWith('hola')
    await waitFor(() => expect(campo()).toHaveValue(''))
  })

  it('Shift+Enter inserta un salto de línea y no envía', async () => {
    const onEnviar = vi.fn().mockResolvedValue({})
    render(<Compositor onEnviar={onEnviar} />)
    await userEvent.type(campo(), 'uno{Shift>}{Enter}{/Shift}dos')
    expect(onEnviar).not.toHaveBeenCalled()
    expect(campo()).toHaveValue('uno\ndos')
  })

  it('no envía vacío ni solo espacios y el botón está deshabilitado', async () => {
    const onEnviar = vi.fn()
    render(<Compositor onEnviar={onEnviar} />)
    const boton = screen.getByRole('button', { name: 'Enviar mensaje' })
    expect(boton).toBeDisabled()
    await userEvent.type(campo(), '   {Enter}')
    expect(onEnviar).not.toHaveBeenCalled()
    expect(boton).toBeDisabled()
  })

  it('el botón envía', async () => {
    const onEnviar = vi.fn().mockResolvedValue({})
    render(<Compositor onEnviar={onEnviar} />)
    await userEvent.type(campo(), 'chau')
    await userEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    expect(onEnviar).toHaveBeenCalledWith('chau')
  })

  it('el contador aparece cerca del límite y no antes', async () => {
    render(<Compositor onEnviar={vi.fn()} />)
    await userEvent.click(campo())
    await userEvent.paste('a'.repeat(100))
    expect(screen.queryByTestId('contador-mensaje')).not.toBeInTheDocument()
    await userEvent.paste('a'.repeat(850))
    expect(screen.getByTestId('contador-mensaje')).toHaveTextContent('50')
  })

  it('no deja pasar de 1000 caracteres', async () => {
    render(<Compositor onEnviar={vi.fn()} />)
    await userEvent.click(campo())
    await userEvent.paste('a'.repeat(1200))
    expect(campo().value).toHaveLength(1000)
  })

  it('si el envío falla conserva el texto y avisa el error', async () => {
    const error = new Error('429')
    const onError = vi.fn()
    render(<Compositor onEnviar={vi.fn().mockRejectedValue(error)} onError={onError} />)
    await userEvent.type(campo(), 'hola{Enter}')
    await waitFor(() => expect(onError).toHaveBeenCalledWith(error))
    expect(campo()).toHaveValue('hola')
  })

  it('mientras se envía ignora un segundo Enter', async () => {
    let resolver
    const onEnviar = vi.fn(() => new Promise((r) => { resolver = r }))
    render(<Compositor onEnviar={onEnviar} />)
    await userEvent.type(campo(), 'hola{Enter}{Enter}')
    expect(onEnviar).toHaveBeenCalledTimes(1)
    resolver({})
  })

  describe('aviso de escritura', () => {
    afterEach(() => vi.useRealTimers())
    const montar = () => {
      vi.useFakeTimers({ shouldAdvanceTime: true })
      const alEscribir = vi.fn()
      render(<Compositor onEnviar={vi.fn().mockResolvedValue({})} onEscribiendo={alEscribir} />)
      return { alEscribir, usuario: userEvent.setup({ advanceTimers: vi.advanceTimersByTime }) }
    }

    it('avisa al teclear y como mucho una vez cada 3 s', async () => {
      const { alEscribir, usuario } = montar()
      await usuario.type(campo(), 'hola')
      expect(alEscribir).toHaveBeenCalledTimes(1)
      vi.advanceTimersByTime(3100)
      await usuario.type(campo(), 'x')
      expect(alEscribir).toHaveBeenCalledTimes(2)
    })

    it('no avisa con texto vacío o solo espacios, ni al borrar todo', async () => {
      const { alEscribir, usuario } = montar()
      await usuario.type(campo(), '   ')
      expect(alEscribir).not.toHaveBeenCalled()
      await usuario.type(campo(), 'a')
      expect(alEscribir).toHaveBeenCalledTimes(1)
      vi.advanceTimersByTime(3100)
      await usuario.clear(campo())
      expect(alEscribir).toHaveBeenCalledTimes(1)
    })

    it('tras enviar o desenfocar el siguiente texto avisa de inmediato', async () => {
      const { alEscribir, usuario } = montar()
      await usuario.type(campo(), 'a{Enter}')
      expect(alEscribir).toHaveBeenCalledTimes(1)
      await usuario.type(campo(), 'b')
      expect(alEscribir).toHaveBeenCalledTimes(2)
      await usuario.tab()
      await usuario.click(campo())
      await usuario.type(campo(), 'c')
      expect(alEscribir).toHaveBeenCalledTimes(3)
    })
  })
})
