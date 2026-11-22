import { useState } from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SeccionFototeca from './SeccionFototeca'

const LAPIZ = 'Cambiar el nombre de la sección'

/** Padre mínimo: guarda el título que devuelve `onGuardar`, como hace la página de perfil. */
function Contenedor({ inicial, onGuardar }) {
  const [titulo, setTitulo] = useState(inicial)
  return <SeccionFototeca titulo={titulo} onGuardar={async (t) => setTitulo(await onGuardar(t))} />
}

function renderSeccion({ titulo = 'Fototeca', onGuardar = vi.fn().mockImplementation(async (t) => t || 'Fototeca') } = {}) {
  render(<Contenedor inicial={titulo} onGuardar={onGuardar} />)
  return { onGuardar }
}

describe('SeccionFototeca', () => {
  it('muestra el título por defecto como h2 y el estado vacío sin botón de subida', () => {
    renderSeccion()
    expect(screen.getByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
    expect(screen.getByText('Todavía no subiste fotos.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /subir/i })).toBeNull()
  })

  it('muestra un título personalizado', () => {
    renderSeccion({ titulo: 'Mis fotitos' })
    expect(screen.getByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
  })

  it('el lápiz abre un campo con el título actual, enfocado y con máximo 30', async () => {
    renderSeccion()
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    const campo = screen.getByRole('textbox', { name: 'Nombre de la sección' })
    expect(campo).toHaveValue('Fototeca')
    expect(campo).toHaveAttribute('maxlength', '30')
    expect(campo).toHaveFocus()
  })

  it('guarda con el botón, recortado, y muestra el título que devuelve el servidor', async () => {
    const { onGuardar } = renderSeccion()
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    const campo = screen.getByRole('textbox', { name: 'Nombre de la sección' })
    await userEvent.clear(campo)
    await userEvent.type(campo, '  Mis fotitos ')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nombre' }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith('Mis fotitos'))
    expect(await screen.findByRole('heading', { level: 2, name: 'Mis fotitos' })).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('button', { name: LAPIZ })).toHaveFocus()
  })

  it('Enter guarda', async () => {
    const { onGuardar } = renderSeccion()
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), ' 2{Enter}')
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith('Fototeca 2'))
  })

  it('Escape y el botón cancelar descartan el cambio sin llamar al servidor', async () => {
    const { onGuardar } = renderSeccion()
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'xx{Escape}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: LAPIZ })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'yy')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
    expect(onGuardar).not.toHaveBeenCalled()
  })

  it('si no cambió nada, cierra sin llamar al servidor', async () => {
    const { onGuardar } = renderSeccion({ titulo: 'Mis fotitos' })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nombre' }))
    expect(onGuardar).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('en blanco restablece el título por defecto (envía vacío)', async () => {
    const { onGuardar } = renderSeccion({ titulo: 'Mis fotitos' })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.clear(screen.getByRole('textbox', { name: 'Nombre de la sección' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar nombre' }))
    await waitFor(() => expect(onGuardar).toHaveBeenCalledWith(''))
    expect(await screen.findByRole('heading', { level: 2, name: 'Fototeca' })).toBeInTheDocument()
  })

  it('si el servidor falla, sigue editando y muestra el error', async () => {
    const onGuardar = vi.fn().mockRejectedValue(new Error('El título no puede superar los 30 caracteres'))
    renderSeccion({ onGuardar })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre de la sección' }), 'x{Enter}')
    expect(await screen.findByText('El título no puede superar los 30 caracteres')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Nombre de la sección' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('textbox', { name: 'Nombre de la sección' })).toHaveValue('Fototecax')
  })
})
