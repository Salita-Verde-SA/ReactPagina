import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TarjetaLugarChat from './TarjetaLugarChat'
import TarjetaPerfilChat from './TarjetaPerfilChat'

const lugar = (extra = {}) => ({
  id: 'l1',
  nombre: 'Club Vértigo',
  tipo: 'BOLICHE',
  localidad: 'GODOY_CRUZ',
  foto: '/img/Lugares/Queen.jpg',
  verificado: true,
  ...extra,
})

const perfil = (extra = {}) => ({
  id: 'u9',
  username: 'martina',
  nombre: 'Martina',
  fotoPerfil: '',
  verificado: true,
  privada: false,
  ...extra,
})

const dentro = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('TarjetaLugarChat', () => {
  it('es un enlace a /lugar/{id} con logo, nombre con tick, "{Tipo} · {Localidad}" y "Ver lugar"', () => {
    const { container } = dentro(<TarjetaLugarChat lugar={lugar()} propia={false} />)
    const tarjeta = screen.getByRole('link', { name: /Club Vértigo/ })
    expect(tarjeta).toHaveAttribute('href', '/lugar/l1')
    expect(container.querySelector('img')).toHaveAttribute('src', '/img/Lugares/Queen.jpg')
    expect(screen.getByText('Club Vértigo')).toBeInTheDocument()
    expect(container.querySelector('.ui-tick')).not.toBeNull()
    expect(screen.getByText('Boliches · Godoy Cruz')).toBeInTheDocument()
    expect(screen.getByText('Ver lugar')).toBeInTheDocument()
  })

  it('sin foto muestra el ícono del tipo y sin verificar no lleva tick', () => {
    const { container } = dentro(<TarjetaLugarChat lugar={lugar({ foto: null, verificado: false })} propia={false} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('.ui-tick')).toBeNull()
    expect(container.querySelector('.tarjeta-contenido-chat__icono svg')).not.toBeNull()
  })

  it('lado y borde: ajena a la izquierda, propia con el borde verde', () => {
    const { container, rerender } = dentro(<TarjetaLugarChat lugar={lugar()} propia={false} />)
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--otra')
    rerender(
      <MemoryRouter>
        <TarjetaLugarChat lugar={lugar()} propia />
      </MemoryRouter>
    )
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--mia')
  })

  it('el texto opcional es texto plano, sin interpretar HTML ni enlazar', () => {
    const { container } = dentro(<TarjetaLugarChat lugar={lugar()} texto={'<b>¿Vamos?</b> https://x.com'} propia={false} />)
    expect(screen.getByText('<b>¿Vamos?</b> https://x.com')).toBeInTheDocument()
    expect(container.querySelector('.tarjeta-evento-chat__texto b')).toBeNull()
    expect(container.querySelectorAll('a')).toHaveLength(1)
  })

  it('con lugar nulo muestra el reemplazo sin enlace, sin foto ni nombre, y conserva el texto', () => {
    const { container } = dentro(<TarjetaLugarChat lugar={null} texto="mirá este" propia={false} />)
    expect(screen.getByText('Este lugar ya no está disponible.')).toBeInTheDocument()
    expect(screen.getByText('mirá este')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.querySelector('img')).toBeNull()
  })
})

describe('TarjetaPerfilChat', () => {
  it('es un enlace a /perfil/{username} con avatar, nombre con tick, @username y "Ver perfil"', () => {
    const { container } = dentro(<TarjetaPerfilChat perfil={perfil()} propia={false} />)
    const tarjeta = screen.getByRole('link', { name: /Martina/ })
    expect(tarjeta).toHaveAttribute('href', '/perfil/martina')
    expect(screen.getByRole('img', { name: 'Martina' })).toBeInTheDocument()
    expect(container.querySelector('.ui-tick')).not.toBeNull()
    expect(screen.getByText('@martina')).toBeInTheDocument()
    expect(screen.getByText('Ver perfil')).toBeInTheDocument()
    expect(screen.queryByText('Cuenta privada')).toBeNull()
  })

  it('una cuenta privada lleva la insignia "Cuenta privada" y sin verificar no lleva tick', () => {
    const { container } = dentro(<TarjetaPerfilChat perfil={perfil({ privada: true, verificado: false })} propia={false} />)
    expect(screen.getByText('Cuenta privada')).toBeInTheDocument()
    expect(container.querySelector('.ui-tick')).toBeNull()
  })

  it('lado y borde, y texto opcional como texto plano', () => {
    const { container } = dentro(<TarjetaPerfilChat perfil={perfil()} texto="<i>mirala</i>" propia />)
    expect(container.querySelector('.tarjeta-evento-chat')).toHaveClass('tarjeta-evento-chat--mia')
    expect(screen.getByText('<i>mirala</i>')).toBeInTheDocument()
    expect(container.querySelector('.tarjeta-evento-chat__texto i')).toBeNull()
  })

  it('con perfil nulo muestra el reemplazo sin enlace, avatar ni nombre', () => {
    const { container } = dentro(<TarjetaPerfilChat perfil={null} propia={false} />)
    expect(screen.getByText('Este perfil no está disponible.')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('.ui-tick')).toBeNull()
  })
})
