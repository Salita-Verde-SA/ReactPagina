import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Campo from './Campo'
import CampoContrasena from './CampoContrasena'

describe('Campo con etiqueta flotante', () => {
  it('dibuja la etiqueta DENTRO del envoltorio, asociada por for/id, con placeholder vacío para :placeholder-shown', () => {
    const { container } = render(<Campo etiquetaFlotante etiqueta="Usuario" icono="usuario" />)
    const envoltorio = container.querySelector('.ui-campo-envoltorio')
    const etiqueta = envoltorio.querySelector('label')
    expect(etiqueta).toHaveTextContent('Usuario')
    expect(etiqueta).toHaveClass('ui-campo-etiqueta--flotante')
    const input = screen.getByLabelText('Usuario')
    expect(etiqueta).toHaveAttribute('for', input.id)
    expect(input).toHaveAttribute('placeholder', ' ')
    expect(input).toHaveClass('ui-campo--flotante')
    expect(envoltorio).toHaveClass('ui-campo-envoltorio--flotante')
  })
  it('sin ícono ni acción también crea envoltorio y la etiqueta va después del input', () => {
    const { container } = render(<Campo etiquetaFlotante etiqueta="Nombre" />)
    const envoltorio = container.querySelector('.ui-campo-envoltorio')
    const input = envoltorio.querySelector('input')
    expect(Boolean(input.compareDocumentPosition(envoltorio.querySelector('label')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true)
  })
  it('conserva un placeholder del llamador (sugerencia que aparece solo con foco)', () => {
    render(<Campo etiquetaFlotante etiqueta="Clave" placeholder="Mínimo 8" />)
    expect(screen.getByLabelText('Clave')).toHaveAttribute('placeholder', 'Mínimo 8')
  })
  it('el error sigue debajo del campo y enlazado con aria-describedby', () => {
    const { container } = render(<Campo etiquetaFlotante etiqueta="Usuario" error="Ingresá tu usuario." />)
    const input = screen.getByLabelText('Usuario')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    const error = document.getElementById(input.getAttribute('aria-describedby'))
    expect(error).toHaveTextContent('Ingresá tu usuario.')
    expect(container.querySelector('.ui-campo-envoltorio').contains(error)).toBe(false)
  })
  it('date y select quedan siempre flotados (no tienen estado vacío visible)', () => {
    const { container } = render(
      <>
        <Campo etiquetaFlotante etiqueta="Nacimiento" type="date" />
        <Campo etiquetaFlotante etiqueta="Localidad" as="select"><option>a</option></Campo>
        <Campo etiquetaFlotante etiqueta="Nombre" />
      </>
    )
    const envoltorios = container.querySelectorAll('.ui-campo-envoltorio')
    expect(envoltorios[0]).toHaveAttribute('data-flotada', 'siempre')
    expect(envoltorios[1]).toHaveAttribute('data-flotada', 'siempre')
    expect(envoltorios[2]).not.toHaveAttribute('data-flotada')
  })
  it('sin la prop, el comportamiento clásico no cambia (etiqueta fuera del envoltorio)', () => {
    const { container } = render(<Campo etiqueta="Usuario" icono="usuario" />)
    expect(container.querySelector('.ui-campo-envoltorio label')).toBeNull()
    expect(screen.getByLabelText('Usuario')).not.toHaveAttribute('placeholder')
  })
})

describe('CampoContrasena flotante', () => {
  it('reenvía etiquetaFlotante y mantiene el ojo dentro del envoltorio', () => {
    const { container } = render(<CampoContrasena etiquetaFlotante etiqueta="Contraseña" />)
    const envoltorio = container.querySelector('.ui-campo-envoltorio--flotante')
    expect(envoltorio.querySelector('label')).toHaveTextContent('Contraseña')
    expect(envoltorio.querySelector('button')).toHaveAccessibleName('Mostrar contraseña')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'password')
  })
})
