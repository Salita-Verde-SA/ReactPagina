import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SeccionGeneros from './SeccionGeneros'

function renderSeccion(props) {
  return render(
    <MemoryRouter>
      <SeccionGeneros titulo="Mis géneros" {...props} />
    </MemoryRouter>
  )
}

describe('SeccionGeneros', () => {
  it('muestra chips no interactivos con las etiquetas del catálogo (géneros y tipos de lugar)', () => {
    renderSeccion({ generos: ['techno', 'rap'], tiposLugar: ['BOLICHE'] })
    expect(screen.getByRole('heading', { level: 2, name: 'Mis géneros' })).toBeInTheDocument()
    expect(screen.getByText('Techno')).toBeInTheDocument()
    expect(screen.getByText('Rap x Freestyle')).toBeInTheDocument()
    expect(screen.getByText('Boliches')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('un slug fuera del catálogo se muestra tal cual en vez de romper', () => {
    renderSeccion({ generos: ['polka-espacial'], tiposLugar: [] })
    expect(screen.getByText('polka-espacial')).toBeInTheDocument()
  })

  it('vacía: el dueño ve la pista y un tercero nada', () => {
    const vacio = { texto: 'Todavía no elegiste tus géneros.', accion: 'Elegir mis géneros', to: '/gustos' }
    const { unmount } = renderSeccion({ generos: [], tiposLugar: [], propia: true, vacio })
    expect(screen.getByRole('link', { name: 'Elegir mis géneros' })).toHaveAttribute('href', '/gustos')
    unmount()
    expect(renderSeccion({ generos: [], tiposLugar: [], propia: false, vacio }).container).toBeEmptyDOMElement()
  })
})
