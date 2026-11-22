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
})
