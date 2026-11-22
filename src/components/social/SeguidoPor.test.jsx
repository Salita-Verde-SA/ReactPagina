import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SeguidoPor from './SeguidoPor'

const persona = (id) => ({ id, username: `u${id}`, fotoPerfil: '' })

function renderizar(props) {
  return render(
    <MemoryRouter>
      <SeguidoPor {...props} />
    </MemoryRouter>
  )
}

describe('SeguidoPor', () => {
  it('no renderiza nada sin personas en común', () => {
    const { container } = renderizar({ total: 0, muestra: [] })
    expect(container).toBeEmptyDOMElement()
  })

  it('no renderiza nada si faltan los datos', () => {
    const { container } = renderizar({ total: undefined, muestra: undefined })
    expect(container).toBeEmptyDOMElement()
  })

  it('con una persona usa el singular', () => {
    renderizar({ total: 1, muestra: [persona('1')] })
    expect(screen.getByText('1 persona que seguís sigue esta cuenta')).toBeInTheDocument()
  })

  it('con varias usa el plural y dibuja a lo sumo 3 avatares', () => {
    const { container } = renderizar({ total: 7, muestra: [persona('1'), persona('2'), persona('3'), persona('4')] })
    expect(screen.getByText('7 personas que seguís siguen esta cuenta')).toBeInTheDocument()
    expect(container.querySelectorAll('.ui-avatar')).toHaveLength(3)
  })

  it('enlaza a la lista de seguidores si recibe `to`', () => {
    renderizar({ total: 2, muestra: [persona('1')], to: '/perfil/ana/seguidores' })
    expect(screen.getByRole('link', { name: /2 personas que seguís siguen esta cuenta/ }))
      .toHaveAttribute('href', '/perfil/ana/seguidores')
  })

  it('sin `to` no es un enlace', () => {
    renderizar({ total: 2, muestra: [persona('1')] })
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
