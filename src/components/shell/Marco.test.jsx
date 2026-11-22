import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../Header', () => ({ default: () => <header>cabecera</header> }))
vi.mock('../Footer', () => ({ default: () => <footer>pie del sitio</footer> }))
vi.mock('./TusPlanes', () => ({ default: () => null }))

import Marco from './Marco'

const renderEn = (ruta) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route element={<Marco isDarkMode toggleTheme={() => {}} />}>
          <Route path="/" element={<p>inicio</p>} />
          <Route path="/mensajes" element={<p>lista</p>} />
          <Route path="/perfil" element={<p>mi perfil</p>} />
          <Route path="/perfil/:username" element={<p>perfil ajeno</p>} />
          <Route path="/perfil/:username/seguidores" element={<p>seguidores</p>} />
          <Route path="/mensajes/:id" element={<p>hilo</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )

describe('Marco: pie de página', () => {
  it('se muestra en las páginas normales', () => {
    renderEn('/')
    expect(screen.getByText('pie del sitio')).toBeInTheDocument()
  })

  it.each(['/mensajes', '/mensajes/c1'])('no se muestra en %s (pantalla de alto completo)', (ruta) => {
    renderEn(ruta)
    expect(screen.queryByText('pie del sitio')).not.toBeInTheDocument()
  })

  it.each(['/perfil', '/perfil/bea'])('en %s el pie va en su propio panel fuera del principal y el principal ocupa el primer pliegue', (ruta) => {
    renderEn(ruta)
    const principal = screen.getByRole('main')
    expect(principal).toHaveClass('ui-principal--perfil')
    expect(principal).not.toContainElement(screen.getByText('pie del sitio'))
    expect(screen.getByTestId('pie-panel')).toHaveClass('ui-panel')
    expect(screen.getByTestId('pie-panel')).toContainElement(screen.getByText('pie del sitio'))
  })

  it.each(['/', '/perfil/bea/seguidores'])('en %s no se aplica el layout de perfil', (ruta) => {
    renderEn(ruta)
    expect(screen.getByRole('main')).not.toHaveClass('ui-principal--perfil')
    expect(screen.queryByTestId('pie-panel')).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toContainElement(screen.getByText('pie del sitio'))
  })
})
