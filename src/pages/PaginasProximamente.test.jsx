import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import HistorialCompras from './HistorialCompras'
import EditarFormasPago from './EditarFormasPago'
import AutenticacionDosFactores from './AutenticacionDosFactores'
import DispositivosConectados from './DispositivosConectados'
import NotificacionesConfig from './NotificacionesConfig'
import IdiomaRegion from './IdiomaRegion'
import Notificaciones from './Notificaciones'
import Favoritos from './Favoritos'
import MiCalendario from './MiCalendario'

const paginas = [
  ['HistorialCompras', <HistorialCompras />],
  ['EditarFormasPago', <EditarFormasPago />],
  ['AutenticacionDosFactores', <AutenticacionDosFactores />],
  ['DispositivosConectados', <DispositivosConectados />],
  ['NotificacionesConfig', <NotificacionesConfig />],
  ['IdiomaRegion', <IdiomaRegion />],
  ['Notificaciones', <Notificaciones />],
  ['Favoritos', <Favoritos />],
  ['MiCalendario', <MiCalendario />],
]

describe.each(paginas.map(([nombre]) => nombre))('%s', (nombre) => {
  it('muestra Próximamente sin datos de ejemplo ni enlaces a /mis-entradas', () => {
    const elemento = paginas.find(([n]) => n === nombre)[1]
    const { container } = render(<MemoryRouter>{elemento}</MemoryRouter>)
    expect(screen.getByText('Próximamente')).toBeInTheDocument()
    expect(screen.getByRole('heading')).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/2025/)
    expect(container.innerHTML).not.toMatch(/pravatar/)
    expect(container.innerHTML).not.toMatch(/\/mis-entradas/)
    expect(container.querySelector('form')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })
})
