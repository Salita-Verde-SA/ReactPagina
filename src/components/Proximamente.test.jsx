import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Proximamente from './Proximamente'
import Icono from './ui/Icono'

const renderComp = (props) =>
  render(
    <MemoryRouter>
      <Proximamente {...props} />
    </MemoryRouter>
  )

describe('Proximamente', () => {
  it('muestra el título, el texto "Próximamente" y un enlace para volver', () => {
    renderComp({ titulo: 'Historial de compras' })
    expect(screen.getByRole('heading', { name: 'Historial de compras' })).toBeInTheDocument()
    expect(screen.getByText('Próximamente')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /volver/i })).toHaveAttribute('href', '/')
  })

  it('usa el destino y el texto de vuelta indicados, y el texto descriptivo', () => {
    renderComp({
      titulo: 'Notificaciones',
      texto: 'Vas a poder ver tus avisos acá.',
      volverA: '/configuracion',
      volverTexto: 'Volver a configuración',
    })
    expect(screen.getByText('Vas a poder ver tus avisos acá.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver a configuración/ })).toHaveAttribute('href', '/configuracion')
  })

  it('ignora una prop fase: el roadmap interno no se muestra a la gente', () => {
    renderComp({ titulo: 'Favoritos', fase: 'Fase 4' })
    expect(screen.queryByText(/Fase/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/prevista/i)).not.toBeInTheDocument()
  })

  it('tiene un único h1 y la etiqueta Próximamente como insignia', () => {
    const { container } = renderComp({ titulo: 'Favoritos' })
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Favoritos')
    expect(container.querySelector('.ui-insignia')).toHaveTextContent('Próximamente')
  })

  it('por defecto dibuja el ícono de reloj y no usa fuentes CDN', () => {
    const { container } = renderComp({ titulo: 'Favoritos' })
    const { container: reloj } = render(<Icono nombre="reloj" />)
    expect(container.querySelector('.ui-estado-vacio svg').innerHTML).toBe(reloj.querySelector('svg').innerHTML)
    expect(container.querySelector('i')).toBeNull()
  })

  it('usa el ícono de sección indicado (decorativo)', () => {
    const { container } = renderComp({ titulo: 'Mi calendario', icono: 'calendario' })
    const { container: esperado } = render(<Icono nombre="calendario" />)
    const svg = container.querySelector('.ui-estado-vacio svg')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg.innerHTML).toBe(esperado.querySelector('svg').innerHTML)
  })
})
