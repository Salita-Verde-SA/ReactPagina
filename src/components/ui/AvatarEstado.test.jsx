import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Avatar from './Avatar'
import { textoEstadoActividad } from '../../utils/estadoActividad'

describe('textoEstadoActividad (solo formato; el cálculo lo hace el servidor)', () => {
  it.each([
    ['1D', 'Activo hace 1 día'],
    ['3D', 'Activo hace 3 días'],
    ['6D', 'Activo hace 6 días'],
    ['1W', 'Activo hace 1 semana'],
    ['3W', 'Activo hace 3 semanas'],
    ['1M', 'Activo hace 1 mes'],
    ['11M', 'Activo hace 11 meses'],
    ['1Y', 'Activo hace 1 año'],
    ['2Y', 'Activo hace 2 años'],
  ])('%s -> %s', (codigo, esperado) => {
    expect(textoEstadoActividad({ enLinea: false, inactivoDesde: codigo })).toBe(esperado)
  })

  it('en línea', () => {
    expect(textoEstadoActividad({ enLinea: true })).toBe('En línea')
  })

  it.each([null, undefined, {}, { enLinea: false }, { enLinea: false, inactivoDesde: 'raro' }])(
    'sin estado visible (%j) no hay texto',
    (estado) => {
      expect(textoEstadoActividad(estado)).toBeNull()
    }
  )
})

describe('Avatar con estado', () => {
  it('en línea muestra un punto verde y el texto para lectores', () => {
    const { container } = render(<Avatar nombre="Ana Pérez" estado={{ enLinea: true }} />)
    expect(container.querySelector('.ui-avatar__estado--en-linea')).not.toBeNull()
    expect(screen.getByText('En línea')).toHaveClass('solo-lectores')
  })

  it('inactivo muestra la píldora con el código y el texto accesible', () => {
    const { container } = render(<Avatar nombre="Ana Pérez" estado={{ enLinea: false, inactivoDesde: '2W' }} />)
    const pildora = container.querySelector('.ui-avatar__estado--inactivo')
    expect(pildora).toHaveTextContent('2W')
    expect(pildora).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText('Activo hace 2 semanas')).toHaveClass('solo-lectores')
  })

  it.each([null, undefined, { enLinea: false }])('sin estado visible (%j) no dibuja nada', (estado) => {
    const { container } = render(<Avatar nombre="Ana Pérez" estado={estado} />)
    expect(container.querySelector('[class*="ui-avatar__estado"]')).toBeNull()
    expect(container.querySelector('.solo-lectores')).toBeNull()
  })

  it('con foto también muestra el indicador y la imagen conserva su alt', () => {
    const { container } = render(<Avatar src="/a.jpg" nombre="Ana Pérez" estado={{ enLinea: true }} />)
    expect(screen.getByRole('img', { name: 'Ana Pérez' })).toHaveAttribute('src', '/a.jpg')
    expect(container.querySelector('.ui-avatar__estado--en-linea')).not.toBeNull()
  })

  it('el indicador no cambia el nombre accesible del avatar', () => {
    render(<Avatar nombre="Ana Pérez" estado={{ enLinea: true }} />)
    expect(screen.getByRole('img', { name: 'Ana Pérez' })).toBeInTheDocument()
  })

  it('el tamaño del indicador acompaña al del avatar (clase de tamaño en el contenedor)', () => {
    const { container } = render(<Avatar nombre="Ana" tamanio="lg" estado={{ enLinea: true }} />)
    expect(container.querySelector('.ui-avatar-estado.ui-avatar-estado--lg')).not.toBeNull()
  })
})
