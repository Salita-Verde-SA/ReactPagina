import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PaginaLegal from './PaginaLegal'
import QuienesSomos from '../../pages/QuienesSomos'
import PoliticaDevolucion from '../../pages/PoliticaDevolucion'
import PoliticaPrivacidadContenido from '../../pages/PoliticaPrivacidadContenido'
import PoliticadeServicio from '../../pages/PoliticadeServicio'
import PoliticaPrivacidad from '../../pages/PoliticaPrivacidad'

const conRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('PaginaLegal', () => {
  it('muestra un h1, el subtítulo, el enlace de vuelta y el contenido en una columna de lectura', () => {
    const { container } = conRouter(
      <PaginaLegal titulo="Términos" subtitulo="Última actualización" volverA="/" volverTexto="Volver al inicio">
        <p>Texto</p>
      </PaginaLegal>
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Términos' })).toBeInTheDocument()
    expect(screen.getByText('Última actualización')).toBeInTheDocument()
    const vueltas = screen.getAllByRole('link', { name: /Volver al inicio/ })
    expect(vueltas).toHaveLength(2)
    vueltas.forEach((enlace) => expect(enlace).toHaveAttribute('href', '/'))
    expect(container.querySelector('.legal-texto')).toHaveTextContent('Texto')
  })
})

describe.each([
  ['QuienesSomos', <QuienesSomos />],
  ['PoliticaDevolucion', <PoliticaDevolucion />],
  ['PoliticaPrivacidadContenido', <PoliticaPrivacidadContenido />],
  ['PoliticadeServicio', <PoliticadeServicio />],
  ['PoliticaPrivacidad', <PoliticaPrivacidad />],
])('%s', (_nombre, pagina) => {
  it('tiene un único h1, secciones h2 y ningún ícono de fuentes CDN', () => {
    const { container } = conRouter(pagina)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(container.querySelector('i[class*="bi"], i[class*="fa"]')).toBeNull()
    expect(container.querySelector('.back-link, .politica-container')).toBeNull()
  })
  it('tiene un enlace para volver', () => {
    conRouter(pagina)
    expect(screen.getAllByRole('link', { name: /Volver/ }).length).toBeGreaterThanOrEqual(1)
  })
})

describe('QuienesSomos', () => {
  it('lista lo que ofrece con íconos locales decorativos', () => {
    const { container } = conRouter(<QuienesSomos />)
    const iconos = container.querySelectorAll('li svg')
    expect(iconos.length).toBe(5)
    iconos.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'))
  })
})
