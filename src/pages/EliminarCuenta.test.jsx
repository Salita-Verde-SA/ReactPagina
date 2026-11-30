import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../hooks/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

import { useAuth } from '../hooks/useAuth'
import { ModalContext } from '../context/ModalContext'
import EliminarCuenta from './EliminarCuenta'

describe('EliminarCuenta', () => {
  it('renderiza el aviso de advertencia y el campo de confirmación sin romper', () => {
    useAuth.mockReturnValue({ deshabilitarCuenta: vi.fn() })
    render(
      <MemoryRouter>
        <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}>
          <EliminarCuenta />
        </ModalContext.Provider>
      </MemoryRouter>
    )
    expect(screen.getByText('Atención')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })
})
