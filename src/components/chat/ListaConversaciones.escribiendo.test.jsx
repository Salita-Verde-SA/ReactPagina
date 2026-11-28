import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ListaConversaciones from './ListaConversaciones'

const conv = (id, extra = {}) => ({
  id,
  usuario: { id: `u-${id}`, username: `user${id}`, nombre: 'Bea', apellido: 'Paz', fotoPerfil: '', estadoActividad: null },
  ultimoMensaje: { autorId: `u-${id}`, texto: 'hola', creado: '2026-11-22T12:00:00Z' },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
  ...extra,
})

const grupo = (id, extra = {}) => ({
  id,
  tipo: 'GRUPO',
  usuario: null,
  grupo: { nombre: 'Los pibes', tieneFoto: false, cantidadMiembros: 4, avatares: [], esAdmin: false },
  ultimoMensaje: { autorId: 'u-x', texto: 'buenas', creado: '2026-11-22T12:00:00Z', autor: { id: 'u-x', nombre: 'Ana' } },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  ...extra,
})

const renderLista = (conversaciones, escribiendo) =>
  render(
    <MemoryRouter>
      <ListaConversaciones conversaciones={conversaciones} usuarioId="yo" escribiendo={escribiendo} />
    </MemoryRouter>
  )

describe('ListaConversaciones: escribiendo…', () => {
  it('una 1:1 reemplaza la vista previa por "escribiendo…" en verde e itálica', () => {
    renderLista([conv('c1')], { c1: [{ id: 'u-c1', nombre: 'Bea' }] })
    const enlace = screen.getByRole('link', { name: /Bea Paz/ })
    const previa = within(enlace).getByText('escribiendo…')
    expect(previa).toHaveClass('chat-lista__previa--escribiendo')
    expect(within(enlace).queryByText('hola')).toBeNull()
  })

  it('un grupo usa la frase según cuántas personas escriben (1, 2 y 3 o más)', () => {
    const uno = renderLista([grupo('g1')], { g1: [{ id: 'a', nombre: 'Ana' }] })
    expect(screen.getByText('Ana está escribiendo…')).toBeInTheDocument()
    uno.unmount()
    const dos = renderLista([grupo('g1')], { g1: [{ id: 'a', nombre: 'Ana' }, { id: 'b', nombre: 'Juan' }] })
    expect(screen.getByText('Ana y Juan están escribiendo…')).toBeInTheDocument()
    dos.unmount()
    renderLista([grupo('g1')], { g1: [{ id: 'a', nombre: 'Ana' }, { id: 'b', nombre: 'Juan' }, { id: 'c', nombre: 'Lu' }] })
    expect(screen.getByText('Varias personas están escribiendo…')).toBeInTheDocument()
  })

  it('vuelve la vista previa cuando la conversación ya no figura escribiendo', () => {
    const { rerender } = renderLista([conv('c1')], { c1: [{ id: 'u-c1', nombre: 'Bea' }] })
    expect(screen.getByText('escribiendo…')).toBeInTheDocument()
    rerender(
      <MemoryRouter>
        <ListaConversaciones conversaciones={[conv('c1')]} usuarioId="yo" escribiendo={{}} />
      </MemoryRouter>
    )
    expect(screen.queryByText('escribiendo…')).toBeNull()
    expect(screen.getByText('hola')).toBeInTheDocument()
  })

  it('no muestra el ícono de evento mientras escriben y solo afecta a la conversación indicada', () => {
    const evento = { autorId: 'u-c1', tipo: 'EVENTO', texto: null, creado: '2026-11-22T12:00:00Z' }
    renderLista([conv('c1', { ultimoMensaje: evento }), conv('c2')], { c1: [{ id: 'u-c1', nombre: 'Bea' }] })
    const fila1 = screen.getAllByRole('link')[0]
    expect(within(fila1).getByText('escribiendo…')).toBeInTheDocument()
    expect(fila1.querySelector('svg')).toBeNull()
    expect(within(screen.getAllByRole('link')[1]).getByText('hola')).toBeInTheDocument()
  })

  it('no anuncia cada sondeo: sin aria-live en la lista', () => {
    const { container } = renderLista([conv('c1')], { c1: [{ id: 'u-c1', nombre: 'Bea' }] })
    expect(container.querySelector('[aria-live]')).toBeNull()
  })

  it('sin la prop escribiendo la lista se ve como siempre', () => {
    renderLista([conv('c1')])
    expect(screen.getByText('hola')).toBeInTheDocument()
  })
})

describe('ListaConversaciones: vista previa de lugar y perfil', () => {
  const previa = (tipo, extra = {}) => ({ autorId: 'u-c1', tipo, texto: null, creado: '2026-11-22T12:00:00Z', ...extra })

  it('un lugar compartido lleva su ícono y "Te compartió un lugar"; un perfil, el suyo', () => {
    renderLista([conv('c1', { ultimoMensaje: previa('LUGAR') }), conv('c2', { ultimoMensaje: previa('PERFIL', { autorId: 'yo' }) })])
    const [f1, f2] = screen.getAllByRole('link')
    expect(within(f1).getByText('Te compartió un lugar')).toBeInTheDocument()
    expect(f1.querySelector('.chat-lista__previa svg')).not.toBeNull()
    expect(within(f2).getByText('Vos: Compartiste un perfil')).toBeInTheDocument()
    expect(f2.querySelector('.chat-lista__previa svg')).not.toBeNull()
  })

  it('una lápida de lugar no lleva ícono', () => {
    renderLista([conv('c1', { ultimoMensaje: previa('LUGAR', { eliminado: true }) })])
    expect(screen.getByRole('link').querySelector('.chat-lista__previa svg')).toBeNull()
  })
})
