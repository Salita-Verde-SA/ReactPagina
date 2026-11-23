import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FichaLugar from './FichaLugar'

const lugar = { id: 'L1', nombre: 'Club Retro', logo: '/img/logo.png', tipo: 'BOLICHE', verificado: true }

function renderFicha(props) {
  return render(
    <MemoryRouter>
      <FichaLugar lugar={lugar} {...props} />
    </MemoryRouter>
  )
}

describe('FichaLugar', () => {
  it('es un enlace al lugar con su nombre, el logo decorativo y el tick verde si está verificado', () => {
    renderFicha()
    const enlace = screen.getByRole('link', { name: /Club Retro/ })
    expect(enlace).toHaveAttribute('href', '/lugar/L1')
    expect(screen.getByRole('heading', { name: /Club Retro/ })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Cuenta verificada' })).toBeInTheDocument()
    expect(enlace.querySelector('img')).toHaveAttribute('alt', '')
  })

  it('sin verificar no lleva tick y sin logo muestra el ícono del tipo en lugar de una imagen', () => {
    renderFicha({ lugar: { ...lugar, logo: null, verificado: false } })
    expect(screen.queryByRole('img', { name: 'Cuenta verificada' })).toBeNull()
    expect(document.querySelector('.ui-lugar__foto img')).toBeNull()
    expect(document.querySelector('.ui-lugar__foto svg')).not.toBeNull()
  })

  it('muestra la línea secundaria (tipo de lugar o "N veces")', () => {
    renderFicha({ detalle: '3 veces' })
    expect(screen.getByText('3 veces')).toBeInTheDocument()
  })

  it('sin detalle usa la etiqueta del tipo de lugar', () => {
    renderFicha()
    expect(screen.getByText('Boliches')).toBeInTheDocument()
  })
})
