import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}`, ApiError: class ApiError extends Error {} }))

import ListaConversaciones from './ListaConversaciones'

const persona = (id, nombre) => ({ id, username: nombre.toLowerCase(), nombre, apellido: '', fotoPerfil: '' })
const grupo = (id, extra = {}, resumen = {}) => ({
  id,
  tipo: 'GRUPO',
  usuario: null,
  ultimoMensaje: { autorId: 'b', texto: 'hola', creado: '2026-11-22T12:00:00Z', tipo: 'TEXTO', autor: { id: 'b', nombre: 'Beto' } },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
  grupo: {
    nombre: 'Previa sábado',
    tieneFoto: false,
    fotoVersion: null,
    cantidadMiembros: 5,
    avatares: [persona('b', 'Beto'), persona('c', 'Cris'), persona('d', 'Dani')],
    soyAdmin: false,
    ...resumen,
  },
  ...extra,
})
const directa = {
  id: 'c1',
  tipo: 'DIRECTA',
  usuario: { id: 'u2', username: 'bea', nombre: 'Bea', apellido: 'Paz', fotoPerfil: '', estadoActividad: null },
  ultimoMensaje: { autorId: 'u2', texto: 'chau', creado: '2026-11-22T12:00:00Z' },
  actualizada: '2026-11-22T12:00:00Z',
  noLeidos: 0,
  soloLectura: false,
}

const renderLista = (conversaciones) =>
  render(
    <MemoryRouter>
      <ListaConversaciones conversaciones={conversaciones} usuarioId="yo" />
    </MemoryRouter>
  )

describe('ListaConversaciones: grupos', () => {
  it('la fila de un grupo enlaza al hilo con el nombre, los avatares apilados y la vista previa con el autor', () => {
    renderLista([grupo('g1'), directa])
    const enlace = screen.getByRole('link', { name: /Previa sábado/ })
    expect(enlace).toHaveAttribute('href', '/mensajes/g1')
    expect(within(enlace).getByText('Beto: hola')).toBeInTheDocument()
    expect(within(enlace).getByRole('group', { name: 'Previa sábado' })).toBeInTheDocument()
    expect(within(enlace).getByText('+1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Bea Paz/ })).toHaveAttribute('href', '/mensajes/c1')
  })

  it('con foto usa la foto del grupo con su versión; sin ella, los avatares', () => {
    renderLista([grupo('g1', {}, { tieneFoto: true, fotoVersion: 'v1' })])
    const img = screen.getByRole('img', { name: 'Previa sábado' })
    expect(img).toHaveAttribute('src', '/api/conversaciones/g1/foto?v=v1')
    expect(screen.queryByRole('group', { name: 'Previa sábado' })).toBeNull()
  })

  it('lo último que escribí yo y un mensaje de sistema se resumen sin nombre de autor', () => {
    renderLista([
      grupo('g1', { ultimoMensaje: { autorId: 'yo', texto: 'listo', creado: '2026-11-22T12:00:00Z', tipo: 'TEXTO' } }),
      grupo('g2', {
        ultimoMensaje: {
          tipo: 'SISTEMA',
          creado: '2026-11-22T12:00:00Z',
          sistema: { accion: 'CREADO', actor: { id: 'yo', nombre: 'Yo', alguien: false, esVos: true }, objetivos: [] },
        },
      }),
    ])
    expect(screen.getByText('Vos: listo')).toBeInTheDocument()
    expect(screen.getByText('Creaste el grupo')).toBeInTheDocument()
  })

  it('los no leídos del grupo se ven con etiqueta accesible', () => {
    renderLista([grupo('g1', { noLeidos: 3 })])
    expect(screen.getByLabelText('3 mensajes sin leer')).toBeInTheDocument()
  })

  it('un grupo sin vista previa no rompe la lista', () => {
    renderLista([grupo('g1', { ultimoMensaje: null })])
    expect(screen.getByRole('link', { name: /Previa sábado/ })).toBeInTheDocument()
  })
})
