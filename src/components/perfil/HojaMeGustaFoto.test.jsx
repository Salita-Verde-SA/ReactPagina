import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: { personasMeGusta: vi.fn() },
}))
vi.mock('../../hooks/useEsMovil', () => ({ useEsMovil: vi.fn(() => true) }))

import { InteraccionesFotoService as S } from '../../services/interaccionesFotoService'
import HojaMeGustaFoto from './HojaMeGustaFoto'

const p = (id, nombre) => ({ id, username: nombre.toLowerCase(), nombre, fotoPerfil: '', verificado: false })
const pagina = (contenido, pag = 0, total = 1) => ({ contenido, pagina: pag, tamanio: 20, totalElementos: contenido.length, totalPaginas: total })

function dibujar() {
  const onCerrar = vi.fn()
  render(
    <MemoryRouter>
      <HojaMeGustaFoto duenioId="u1" fotoId="f1" onCerrar={onCerrar} />
    </MemoryRouter>
  )
  return { onCerrar }
}

beforeEach(() => {
  S.personasMeGusta.mockReset()
})

describe('HojaMeGustaFoto', () => {
  it('lista a quienes les gustó con enlace a su perfil', async () => {
    S.personasMeGusta.mockResolvedValue(pagina([p('a', 'Ana'), p('b', 'Bruno')]))
    dibujar()
    expect(screen.getByRole('dialog', { name: 'Les gustó' })).toBeInTheDocument()
    const ana = await screen.findByRole('link', { name: /Ana/ })
    expect(ana).toHaveAttribute('href', '/perfil/ana')
    expect(screen.getByRole('link', { name: /Bruno/ })).toBeInTheDocument()
    expect(S.personasMeGusta).toHaveBeenCalledWith('u1', 'f1', { page: 0, size: 20 })
  })

  it('pagina con "Ver más"', async () => {
    S.personasMeGusta.mockResolvedValueOnce(pagina([p('a', 'Ana')], 0, 2))
    S.personasMeGusta.mockResolvedValueOnce(pagina([p('b', 'Bruno')], 1, 2))
    dibujar()
    await userEvent.click(await screen.findByRole('button', { name: 'Ver más' }))
    expect(await screen.findByRole('link', { name: /Bruno/ })).toBeInTheDocument()
    expect(S.personasMeGusta).toHaveBeenLastCalledWith('u1', 'f1', { page: 1, size: 20 })
  })

  it('vacía explica que todavía no le gustó a nadie', async () => {
    S.personasMeGusta.mockResolvedValue(pagina([]))
    dibujar()
    expect(await screen.findByText('Todavía no le gustó a nadie.')).toBeInTheDocument()
  })

  it('error de carga con mensaje accionable', async () => {
    S.personasMeGusta.mockRejectedValue(Object.assign(new Error(''), { status: 500 }))
    dibujar()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('Escape cierra la hoja', async () => {
    S.personasMeGusta.mockResolvedValue(pagina([p('a', 'Ana')]))
    const { onCerrar } = dibujar()
    await screen.findByRole('link', { name: /Ana/ })
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalled()
  })
})
