import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import BioPerfil from './BioPerfil'

describe('BioPerfil', () => {
  it('no renderiza nada sin bio o con solo espacios', () => {
    const { container, rerender } = render(<BioPerfil bio="" />)
    expect(container).toBeEmptyDOMElement()
    rerender(<BioPerfil bio="   " />)
    expect(container).toBeEmptyDOMElement()
    rerender(<BioPerfil />)
    expect(container).toBeEmptyDOMElement()
  })

  it('muestra el texto respetando los saltos de línea', () => {
    render(<BioPerfil bio={'Línea 1\nLínea 2'} />)
    const bio = screen.getByTestId('bio-perfil')
    expect(bio.textContent).toBe('Línea 1\nLínea 2')
    expect(bio).toHaveClass('perfil-bio')
  })

  it('el HTML se muestra como texto y los enlaces no se vuelven enlaces', () => {
    render(<BioPerfil bio={'<img src=x onerror=alert(1)> https://ejemplo.com'} />)
    expect(screen.getByTestId('bio-perfil').textContent).toBe('<img src=x onerror=alert(1)> https://ejemplo.com')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(document.querySelector('img')).toBeNull()
  })
})
