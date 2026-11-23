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

const renderLista = (conversaciones, props = {}) =>
  render(
    <MemoryRouter>
      <ListaConversaciones conversaciones={conversaciones} usuarioId="yo" {...props} />
    </MemoryRouter>
  )

describe('ListaConversaciones', () => {
  it('cada fila enlaza a su hilo con el nombre y la vista previa', () => {
    renderLista([conv('c1')])
    const enlace = screen.getByRole('link', { name: /Bea Paz/ })
    expect(enlace).toHaveAttribute('href', '/mensajes/c1')
    expect(within(enlace).getByText('hola')).toBeInTheDocument()
  })

  it('lo último que escribí yo lleva "Vos: "', () => {
    renderLista([conv('c1', { ultimoMensaje: { autorId: 'yo', texto: 'chau', creado: '2026-11-22T12:00:00Z' } })])
    expect(screen.getByText('Vos: chau')).toBeInTheDocument()
  })

  it('los no leídos se ven con etiqueta accesible y la conversación en negrita', () => {
    renderLista([conv('c1', { noLeidos: 2 }), conv('c2')])
    expect(screen.getByLabelText('2 mensajes sin leer')).toHaveTextContent('2')
    expect(screen.queryByLabelText(/sin leer/, { selector: '[data-c="c2"]' })).toBeNull()
    expect(screen.getAllByLabelText(/sin leer/)).toHaveLength(1)
  })

  it('un solo no leído usa el singular y más de 9 se topa en 9+', () => {
    renderLista([conv('c1', { noLeidos: 1 }), conv('c2', { noLeidos: 25 })])
    expect(screen.getByLabelText('1 mensaje sin leer')).toBeInTheDocument()
    expect(screen.getByLabelText('25 mensajes sin leer')).toHaveTextContent('9+')
  })

  it('marca la conversación activa', () => {
    renderLista([conv('c1'), conv('c2')], { activaId: 'c2' })
    expect(screen.getByRole('link', { name: /Bea Paz/, current: 'page' })).toHaveAttribute('href', '/mensajes/c2')
  })

  it('muestra el texto como texto, sin interpretar HTML', () => {
    const { container } = renderLista([conv('c1', { ultimoMensaje: { autorId: 'u-c1', texto: '<b>x</b><img src=x>', creado: '2026-11-22T12:00:00Z' } })])
    expect(screen.getByText('<b>x</b><img src=x>')).toBeInTheDocument()
    expect(container.querySelector('b')).toBeNull()
    expect(container.querySelector('img[src="x"]')).toBeNull()
  })

  it('indica la presencia si el servidor la entrega', () => {
    renderLista([conv('c1', { usuario: { id: 'u', username: 'b', nombre: 'Bea', apellido: '', fotoPerfil: '', estadoActividad: { enLinea: true } } })])
    expect(screen.getByText(/en línea/i)).toBeInTheDocument()
  })

  it('una vista previa eliminada muestra la lápida sin texto, según quién la escribió', () => {
    renderLista([
      conv('c1', { ultimoMensaje: { autorId: 'u-c1', texto: null, eliminado: true, creado: '2026-11-22T12:00:00Z' } }),
      conv('c2', { ultimoMensaje: { autorId: 'yo', texto: null, eliminado: true, creado: '2026-11-22T12:00:00Z' } }),
    ])
    expect(screen.getByText('Se eliminó este mensaje')).toBeInTheDocument()
    expect(screen.getByText('Eliminaste este mensaje')).toBeInTheDocument()
    expect(screen.queryByText(/Vos:/)).not.toBeInTheDocument()
  })

  it('una conversación sin vista previa (todo oculto) no rompe la fila', () => {
    renderLista([conv('c1', { ultimoMensaje: null })])
    const enlace = screen.getByRole('link', { name: /Bea Paz/ })
    expect(enlace).toHaveAttribute('href', '/mensajes/c1')
    expect(enlace.querySelector('.chat-lista__previa')).toHaveTextContent('')
  })

  it('la vista previa de un evento compartido no muestra título ni texto y lleva ícono', () => {
    const { container } = renderLista([
      conv('c1', { ultimoMensaje: { autorId: 'u-c1', texto: null, tipo: 'EVENTO', creado: '2026-11-22T12:00:00Z' } }),
      conv('c2', { ultimoMensaje: { autorId: 'yo', texto: null, tipo: 'EVENTO', creado: '2026-11-22T12:00:00Z' } }),
    ])
    expect(screen.getByText('Te compartió un evento')).toBeInTheDocument()
    expect(screen.getByText('Vos: Compartiste un evento')).toBeInTheDocument()
    expect(container.querySelectorAll('.chat-lista__previa .ui-icono')).toHaveLength(2)
  })

  it('una vista previa de texto no lleva ícono', () => {
    const { container } = renderLista([conv('c1')])
    expect(container.querySelector('.chat-lista__previa .ui-icono')).toBeNull()
  })

  it('un evento eliminado para todos muestra la lápida y no "compartió un evento"', () => {
    renderLista([conv('c1', { ultimoMensaje: { autorId: 'u-c1', texto: null, tipo: 'EVENTO', eliminado: true, creado: '2026-11-22T12:00:00Z' } })])
    expect(screen.getByText('Se eliminó este mensaje')).toBeInTheDocument()
    expect(screen.queryByText('Te compartió un evento')).toBeNull()
  })
})
