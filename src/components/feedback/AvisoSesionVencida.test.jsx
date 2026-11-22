import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'

let estado
vi.mock('../../context/AuthContext', () => ({ useAuth: () => estado }))

import { ToastProvider } from './Toast'
import AvisoSesionVencida from './AvisoSesionVencida'

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

const montar = (ruta = '/evento/e1?x=1') =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <ToastProvider>
        <AvisoSesionVencida />
        <Ubicacion />
      </ToastProvider>
    </MemoryRouter>
  )

beforeEach(() => {
  estado = { sesionVencida: false, reconocerSesionVencida: vi.fn() }
})

describe('AvisoSesionVencida', () => {
  it('sin sesión vencida no muestra nada', () => {
    montar()
    expect(screen.queryByText(/Se terminó la noche/)).toBeNull()
  })

  it('con sesión vencida muestra el copy, lo reconoce una vez y ofrece Iniciar sesión con redirect a la ruta actual', async () => {
    estado.sesionVencida = true
    montar('/evento/e1?x=1')
    expect(await screen.findByText('Se terminó la noche. Iniciá sesión de nuevo para seguir.')).toBeInTheDocument()
    expect(estado.reconocerSesionVencida).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=%2Fevento%2Fe1%3Fx%3D1')
  })

  it('si ya está en /login?redirect=... (lo llevó una guarda) conserva ese redirect sin anidarlo', async () => {
    estado.sesionVencida = true
    montar('/login?redirect=%2Fcarrito')
    await userEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión' }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=%2Fcarrito')
  })
})
