import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import TarjetaUsuario from './TarjetaUsuario'
import FilaUsuario from '../ui/FilaUsuario'
import CabeceraPerfil from '../perfil/CabeceraPerfil'
import HeaderAcciones from '../shell/HeaderAcciones'

const persona = (extra = {}) => ({ id: '1', username: 'ana', nombre: 'Ana', apellido: 'P', fotoPerfil: '', privada: false, ...extra })

describe('estado de actividad en las listas y el perfil', () => {
  it('la tarjeta de usuario muestra el punto en línea de su estadoActividad', () => {
    const { container } = render(
      <MemoryRouter>
        <TarjetaUsuario usuario={persona({ estadoActividad: { enLinea: true } })} />
      </MemoryRouter>
    )
    expect(container.querySelector('.ui-avatar__estado--en-linea')).not.toBeNull()
    expect(screen.getByText('En línea')).toBeInTheDocument()
  })

  it('la tarjeta muestra la píldora con el tiempo de inactividad', () => {
    render(
      <MemoryRouter>
        <TarjetaUsuario usuario={persona({ estadoActividad: { enLinea: false, inactivoDesde: '1W' } })} />
      </MemoryRouter>
    )
    expect(screen.getByText('1W')).toBeInTheDocument()
    expect(screen.getByText('Activo hace 1 semana')).toBeInTheDocument()
  })

  it('sin estadoActividad (el servidor no lo envía) no hay indicador', () => {
    const { container } = render(
      <MemoryRouter>
        <TarjetaUsuario usuario={persona()} />
      </MemoryRouter>
    )
    expect(container.querySelector('[class*="ui-avatar__estado"]')).toBeNull()
  })

  it('FilaUsuario pasa el estado al avatar', () => {
    const { container } = render(
      <MemoryRouter>
        <FilaUsuario nombre="Ana" username="ana" estado={{ enLinea: true }} />
      </MemoryRouter>
    )
    expect(container.querySelector('.ui-avatar__estado--en-linea')).not.toBeNull()
  })

  it('la cabecera de perfil muestra el estado del avatar grande', () => {
    const { container } = render(
      <MemoryRouter>
        <CabeceraPerfil
          nombre="Ana"
          username="ana"
          estado={{ enLinea: false, inactivoDesde: '3D' }}
          estadisticas={{ seguidores: 1, seguidos: 1, checkIns: 0 }}
        />
      </MemoryRouter>
    )
    expect(container.querySelector('.ui-avatar-estado--lg')).not.toBeNull()
    expect(screen.getByText('Activo hace 3 días')).toBeInTheDocument()
  })

  it('el avatar propio del header muestra siempre el punto verde mientras hay sesión', () => {
    const { container } = render(
      <MemoryRouter>
        <HeaderAcciones
          movil={false}
          usuario={{ id: 'u1', roles: ['USER'] }}
          foto=""
          cantidadCarrito={0}
          mostrarBuscar={false}
          menuAbierto={false}
          botonUsuarioRef={{ current: null }}
          menuUsuarioRef={{ current: null }}
          onCerrar={() => {}}
        />
      </MemoryRouter>
    )
    const boton = container.querySelector('#usuario')
    expect(boton.querySelector('.ui-avatar__estado--en-linea')).not.toBeNull()
    // El nombre accesible es "Tu cuenta": el texto "En línea" lo da el avatar de la página, no se repite acá
    expect(boton).toHaveAccessibleName('Tu cuenta')
    expect(boton.querySelector('.solo-lectores')).toBeNull()
  })
})
