import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Configuraciones from './Configuraciones'

describe('Configuraciones: Tus gustos', () => {
  it('ofrece "Tus gustos" que lleva a /gustos', () => {
    render(<MemoryRouter><Configuraciones /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /Tus gustos/ })).toHaveAttribute('href', '/gustos')
  })
})
