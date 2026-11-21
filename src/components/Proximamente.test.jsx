import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Proximamente from './Proximamente'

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

  it('usa el destino y el texto de vuelta indicados, el texto descriptivo y la fase prevista', () => {
    renderComp({
      titulo: 'Notificaciones',
      texto: 'Vas a poder ver tus avisos acá.',
      fase: 'Fase 8',
      volverA: '/configuracion',
      volverTexto: 'Volver a Configuración',
    })
    expect(screen.getByText('Vas a poder ver tus avisos acá.')).toBeInTheDocument()
    expect(screen.getByText(/Fase 8/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver a Configuración/ })).toHaveAttribute('href', '/configuracion')
  })

  it('sin fase no muestra la línea de fase prevista', () => {
    renderComp({ titulo: 'Favoritos' })
    expect(screen.queryByText(/prevista/i)).not.toBeInTheDocument()
  })
})
