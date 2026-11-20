import { describe, it, expect } from 'vitest'
import { tieneRol, esGerente, esAdmin } from './roles'

describe('roles', () => {
  const casosSinRol = [
    ['null', null],
    ['undefined', undefined],
    ['objeto vacío', {}],
    ['solo USER', { roles: ['USER'] }],
    ['roles que no es array', { roles: 'ADMIN' }],
    ['campos legacy admin/rol sin roles', { admin: true, rol: 'ADMIN' }],
    ['administradorId sin roles', { administradorId: 'a1' }],
  ]

  it.each(casosSinRol)('esAdmin y esGerente son false con %s', (_nombre, usuario) => {
    expect(esAdmin(usuario)).toBe(false)
    expect(esGerente(usuario)).toBe(false)
  })

  it('gerente: esGerente true y esAdmin false', () => {
    const usuario = { roles: ['USER', 'GERENTE'] }
    expect(esGerente(usuario)).toBe(true)
    expect(esAdmin(usuario)).toBe(false)
  })

  it('admin: esAdmin true y esGerente false', () => {
    const usuario = { roles: ['USER', 'ADMIN'] }
    expect(esAdmin(usuario)).toBe(true)
    expect(esGerente(usuario)).toBe(false)
  })

  it('ambos roles a la vez', () => {
    const usuario = { roles: ['USER', 'GERENTE', 'ADMIN'] }
    expect(esAdmin(usuario)).toBe(true)
    expect(esGerente(usuario)).toBe(true)
  })

  it('tieneRol distingue mayúsculas y roles inexistentes', () => {
    expect(tieneRol({ roles: ['USER'] }, 'USER')).toBe(true)
    expect(tieneRol({ roles: ['USER'] }, 'user')).toBe(false)
    expect(tieneRol({ roles: ['USER'] }, 'SUPERMAN')).toBe(false)
  })
})
