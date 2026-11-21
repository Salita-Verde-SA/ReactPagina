import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import FilaUsuario from './FilaUsuario'
import BotonSeguir from './BotonSeguir'
import PerfilBloqueado from './PerfilBloqueado'

const conRouter = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('FilaUsuario', () => {
  it('muestra avatar, nombre, @usuario y la acción provista', () => {
    conRouter(<FilaUsuario nombre="Ana Pérez" username="ana" accion={<button>Seguir</button>} />)
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('@ana')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Ana Pérez' })).toHaveTextContent('AP')
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
  })
  it('con "to" el bloque de identidad es un único enlace al perfil', () => {
    conRouter(<FilaUsuario nombre="Ana" username="ana" to="/perfil/ana" accion={<button>Seguir</button>} />)
    const enlace = screen.getByRole('link')
    expect(enlace).toHaveAttribute('href', '/perfil/ana')
    expect(enlace).toHaveTextContent('@ana')
    expect(enlace).not.toContainElement(screen.getByRole('button', { name: 'Seguir' }))
  })
  it('sin "to" no hay enlace y sin acción no hay botones', () => {
    conRouter(<FilaUsuario nombre="Luis" username="luis" />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('usa la foto cuando existe', () => {
    conRouter(<FilaUsuario nombre="Ana" username="ana" foto="/a.jpg" />)
    expect(screen.getByRole('img', { name: 'Ana' })).toHaveAttribute('src', '/a.jpg')
  })
})

describe('BotonSeguir', () => {
  it('seguir: primario "Seguir" con el usuario en el nombre; llama onSeguir', async () => {
    const onSeguir = vi.fn()
    render(<BotonSeguir estado="seguir" nombre="Ana" onSeguir={onSeguir} />)
    const boton = screen.getByRole('button', { name: 'Seguir a Ana' })
    expect(boton).toHaveTextContent('Seguir')
    expect(boton).toHaveClass('ui-boton--primario')
    await userEvent.click(boton)
    expect(onSeguir).toHaveBeenCalledTimes(1)
  })
  it('siguiendo: secundario con aria-pressed y llama onDejarDeSeguir', async () => {
    const onSeguir = vi.fn()
    const onDejar = vi.fn()
    render(<BotonSeguir estado="siguiendo" nombre="Ana" onSeguir={onSeguir} onDejarDeSeguir={onDejar} />)
    const boton = screen.getByRole('button', { name: 'Siguiendo a Ana' })
    expect(boton).toHaveTextContent('Siguiendo')
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    expect(boton).toHaveClass('ui-boton--secundario')
    await userEvent.click(boton)
    expect(onDejar).toHaveBeenCalledTimes(1)
    expect(onSeguir).not.toHaveBeenCalled()
  })
  it('solicitado: muestra "Solicitado" y no llama onSeguir; cancelar usa onDejarDeSeguir', async () => {
    const onSeguir = vi.fn()
    const onDejar = vi.fn()
    render(<BotonSeguir estado="solicitado" nombre="Ana" onSeguir={onSeguir} onDejarDeSeguir={onDejar} />)
    const boton = screen.getByRole('button', { name: 'Solicitado a Ana' })
    expect(boton).toHaveTextContent('Solicitado')
    await userEvent.click(boton)
    expect(onSeguir).not.toHaveBeenCalled()
    expect(onDejar).toHaveBeenCalledTimes(1)
  })
  it('cargando: deshabilitado, ocupado y sin llamar a nada', async () => {
    const onSeguir = vi.fn()
    render(<BotonSeguir estado="cargando" nombre="Ana" onSeguir={onSeguir} />)
    const boton = screen.getByRole('button')
    expect(boton).toBeDisabled()
    expect(boton).toHaveAttribute('aria-busy', 'true')
    await userEvent.click(boton)
    expect(onSeguir).not.toHaveBeenCalled()
  })
  it('sin nombre usa un nombre accesible genérico', () => {
    render(<BotonSeguir estado="seguir" />)
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeInTheDocument()
  })
  it('un estado desconocido se trata como "seguir"', () => {
    render(<BotonSeguir estado="otro" nombre="Ana" />)
    expect(screen.getByRole('button', { name: 'Seguir a Ana' })).toBeInTheDocument()
  })
})

describe('PerfilBloqueado', () => {
  it('muestra "Esta cuenta es privada" con candado decorativo', () => {
    const { container } = conRouter(<PerfilBloqueado nombre="Ana" />)
    expect(screen.getByText('Esta cuenta es privada')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
  it('incluye la línea explicativa y una ranura de acción', () => {
    conRouter(<PerfilBloqueado nombre="Ana" accion={{ texto: 'Solicitar seguir', onClick: () => {} }} />)
    expect(screen.getByText(/Seguila para ver a dónde va/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Solicitar seguir' })).toBeInTheDocument()
  })
})
