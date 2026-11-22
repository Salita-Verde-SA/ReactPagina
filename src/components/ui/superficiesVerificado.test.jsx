import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../hooks/useMensajes', () => ({
  useMensajes: () => ({
    mensajes: [], hayMas: false, vistoHastaId: null, soloLectura: false, cargando: false, error: null,
    reintentar: vi.fn(), cargarAnteriores: vi.fn(), enviar: vi.fn(), otroEscribiendo: false,
    avisarEscribiendo: vi.fn(), avisarActividad: vi.fn(),
  }),
}))

import TarjetaUsuario from '../social/TarjetaUsuario'
import ContenidoResultado from './ContenidoResultado'
import ListaConversaciones from '../chat/ListaConversaciones'
import HiloMensajes from '../chat/HiloMensajes'
import CabeceraPerfil from '../perfil/CabeceraPerfil'
import { ToastProvider } from '../feedback/Toast'

const persona = (verificado) => ({ id: 'u2', username: 'bea', nombre: 'Bea', apellido: 'Paz', fotoPerfil: '', privada: false, verificado })
const enRouter = (nodo) => render(<MemoryRouter><ToastProvider>{nodo}</ToastProvider></MemoryRouter>)
const tick = () => screen.queryAllByRole('img', { name: 'Cuenta verificada' })

const SUPERFICIES = {
  'tarjeta de usuario (listas, solicitudes, bloqueados, amigos van)': (v) => <TarjetaUsuario usuario={persona(v)} />,
  'resultado de búsqueda (combobox y /buscar)': (v) => <ContenidoResultado tipo="persona" item={persona(v)} />,
  'lista de conversaciones': (v) => (
    <ListaConversaciones conversaciones={[{ id: 'c1', usuario: persona(v), ultimoMensaje: null, noLeidos: 0 }]} usuarioId="yo" />
  ),
  'cabecera del hilo': (v) => <HiloMensajes conversacion={{ id: 'c1', usuario: persona(v), soloLectura: false }} usuarioId="yo" />,
  'cabecera de perfil': (v) => (
    <CabeceraPerfil nombre="Bea Paz" username="bea" verificado={v} estadisticas={{ seguidores: 1, seguidos: 1 }} />
  ),
}

describe('el tick verificado aparece en todas las superficies de personas', () => {
  it.each(Object.entries(SUPERFICIES))('%s: con verificado true hay un tick junto al @usuario/nombre', (_n, fabrica) => {
    enRouter(fabrica(true))
    expect(tick().length).toBeGreaterThanOrEqual(1)
  })

  it.each(Object.entries(SUPERFICIES))('%s: con verificado false o ausente no hay tick', (_n, fabrica) => {
    const { unmount } = enRouter(fabrica(false))
    expect(tick()).toHaveLength(0)
    unmount()
    enRouter(fabrica(undefined))
    expect(tick()).toHaveLength(0)
  })

  it('en la tarjeta el tick va dentro de la línea del @usuario', () => {
    enRouter(<TarjetaUsuario usuario={persona(true)} />)
    expect(screen.getByText('@bea').closest('.ui-nombre-usuario')).toContainElement(tick()[0])
  })
})

describe('guardia: ninguna superficie con @usuario se salta el componente', () => {
  const fuentes = import.meta.glob('/src/**/*.jsx', { query: '?raw', import: 'default', eager: true })
  const conArroba = Object.entries(fuentes).filter(
    ([ruta, codigo]) => !ruta.endsWith('.test.jsx') && /@\{[^}]*(username|displayName)/.test(codigo)
  )

  it('hay superficies detectadas', () => {
    expect(conArroba.length).toBeGreaterThanOrEqual(5)
  })

  it.each(conArroba)('%s usa NombreUsuario', (_ruta, codigo) => {
    expect(codigo).toContain('NombreUsuario')
  })
})
