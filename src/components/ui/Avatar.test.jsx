import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Avatar from './Avatar'
import { iniciales } from '../../utils/iniciales'

describe('iniciales()', () => {
  it('toma la primera letra de las dos primeras palabras en mayúscula', () => {
    expect(iniciales('ana maría pérez')).toBe('AM')
    expect(iniciales('Juan Carlos')).toBe('JC')
  })
  it('una sola palabra devuelve su primera letra', () => {
    expect(iniciales('Juan')).toBe('J')
    expect(iniciales('émile')).toBe('É')
  })
  it('ignora espacios de más', () => {
    expect(iniciales('   ana    pérez  ')).toBe('AP')
  })
  it('vacío, nulo o solo espacios devuelve cadena vacía', () => {
    expect(iniciales('')).toBe('')
    expect(iniciales('   ')).toBe('')
    expect(iniciales(undefined)).toBe('')
    expect(iniciales(null)).toBe('')
  })
})

describe('Avatar', () => {
  it('con foto muestra la imagen con alt igual al nombre', () => {
    render(<Avatar src="/a.jpg" nombre="Ana Pérez" />)
    expect(screen.getByRole('img', { name: 'Ana Pérez' })).toHaveAttribute('src', '/a.jpg')
  })
  it('sin foto muestra las iniciales con nombre accesible', () => {
    render(<Avatar nombre="Ana Pérez" />)
    const avatar = screen.getByRole('img', { name: 'Ana Pérez' })
    expect(avatar).toHaveTextContent('AP')
  })
  it('si la imagen falla se reemplaza por las iniciales', () => {
    render(<Avatar src="/x.jpg" nombre="Juan" />)
    fireEvent.error(screen.getByRole('img', { name: 'Juan' }))
    const avatar = screen.getByRole('img', { name: 'Juan' })
    expect(avatar.tagName).not.toBe('IMG')
    expect(avatar).toHaveTextContent('J')
  })
  it('un src nuevo vuelve a intentar con la imagen', () => {
    const { rerender } = render(<Avatar src="/x.jpg" nombre="Juan" />)
    fireEvent.error(screen.getByRole('img', { name: 'Juan' }))
    rerender(<Avatar src="/y.jpg" nombre="Juan" />)
    expect(screen.getByRole('img', { name: 'Juan' })).toHaveAttribute('src', '/y.jpg')
  })
  it('sin src ni nombre muestra el ícono de usuario con nombre "Usuario"', () => {
    const { container } = render(<Avatar />)
    expect(screen.getByRole('img', { name: 'Usuario' })).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
  it('aplica la clase de tamaño (md por defecto)', () => {
    const { container, rerender } = render(<Avatar nombre="A" />)
    expect(container.firstChild).toHaveClass('ui-avatar--md')
    rerender(<Avatar nombre="A" tamanio="xl" />)
    expect(container.firstChild).toHaveClass('ui-avatar--xl')
  })
})
