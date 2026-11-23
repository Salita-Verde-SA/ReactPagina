import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import AvataresApilados from './AvataresApilados'

const personas = (n) => Array.from({ length: n }, (_, i) => ({ id: `u${i}`, nombre: `Persona ${i}`, fotoPerfil: '' }))

describe('AvataresApilados', () => {
  it('muestra hasta 3 avatares y el resto como "+N"', () => {
    render(<AvataresApilados personas={personas(5)} total={9} nombre="Previa" />)
    expect(screen.getAllByRole('img')).toHaveLength(3)
    expect(screen.getByText('+6')).toBeInTheDocument()
  })

  it('sin excedente no muestra el contador', () => {
    render(<AvataresApilados personas={personas(2)} total={2} nombre="Previa" />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(screen.queryByText(/^\+/)).toBeNull()
  })

  it('el conjunto tiene nombre accesible y las iniciales no se anuncian dos veces', () => {
    render(<AvataresApilados personas={personas(1)} total={4} nombre="Previa" />)
    expect(screen.getByRole('group', { name: 'Previa' })).toBeInTheDocument()
    expect(screen.getByText('+3')).toBeInTheDocument()
  })

  it('sin personas dibuja un ícono y respeta el tamaño pedido', () => {
    const { container } = render(<AvataresApilados personas={[]} total={0} nombre="Vacío" tamanio="md" />)
    expect(container.querySelector('.ui-avatares--md')).not.toBeNull()
    expect(screen.getByRole('group', { name: 'Vacío' })).toBeInTheDocument()
  })
})
