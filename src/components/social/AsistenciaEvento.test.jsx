import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../services/asistenciaService', () => ({
  AsistenciaService: {
    mia: vi.fn(), marcar: vi.fn(), quitar: vi.fn(), ocultar: vi.fn(),
    meGusta: vi.fn(), darMeGusta: vi.fn(), quitarMeGusta: vi.fn(),
  },
}))
vi.mock('../../services/fototecaService', () => ({ FototecaService: { mia: vi.fn() } }))
let autenticado = true
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ autenticado }) }))

import { AsistenciaService } from '../../services/asistenciaService'
import { FototecaService } from '../../services/fototecaService'
import { ConfirmarProvider } from '../feedback/Confirmar'
import { ToastProvider } from '../feedback/Toast'
import AsistenciaEvento from './AsistenciaEvento'
import BotonMeGusta from './BotonMeGusta'

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

function renderEn(elemento) {
  return render(
    <ToastProvider>
      <ConfirmarProvider>
        <MemoryRouter initialEntries={['/evento/e1']}>
          <Routes>
            <Route path="/evento/:id" element={elemento} />
            <Route path="*" element={<p>otra ruta</p>} />
          </Routes>
          <Ubicacion />
        </MemoryRouter>
      </ConfirmarProvider>
    </ToastProvider>
  )
}

async function botonListo(name) {
  const boton = await screen.findByRole('button', { name })
  await waitFor(() => expect(boton).toBeEnabled())
  return boton
}

beforeEach(() => {
  autenticado = true
  Object.values(AsistenciaService).forEach((fn) => fn.mockReset())
  AsistenciaService.mia.mockResolvedValue({ voy: false, oculta: false })
  AsistenciaService.meGusta.mockResolvedValue({ meGusta: false, likes: 3 })
})

describe('AsistenciaEvento', () => {
  it('marca Asistiré, pasa a Vas y confirma con un aviso simple', async () => {
    AsistenciaService.marcar.mockResolvedValue({ voy: true, oculta: false })
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    const boton = await botonListo('Asistiré')
    expect(AsistenciaService.mia).toHaveBeenCalledWith('e1', expect.anything())
    expect(boton).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(boton)

    expect(await screen.findByRole('button', { name: /Vas/ })).toHaveAttribute('aria-pressed', 'true')
    expect(AsistenciaService.marcar).toHaveBeenCalledWith('e1')
    expect(await screen.findByText('Listo, vas a este evento.')).toBeInTheDocument()
  })

  it('si falla vuelve a Asistiré y muestra el error', async () => {
    AsistenciaService.marcar.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    await userEvent.click(await botonListo('Asistiré'))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Asistiré' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('sin sesión lleva a iniciar sesión y no llama a la API', async () => {
    autenticado = false
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    await userEvent.click(screen.getByRole('button', { name: 'Asistiré' }))

    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=/evento/e1')
    expect(AsistenciaService.marcar).not.toHaveBeenCalled()
    expect(AsistenciaService.mia).not.toHaveBeenCalled()
  })

  it('el menú ofrece ocultar de mi actividad solo cuando voy y lo guarda', async () => {
    AsistenciaService.mia.mockResolvedValue({ voy: true, oculta: false })
    AsistenciaService.ocultar.mockResolvedValue({ voy: true, oculta: true })
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    await userEvent.click(await screen.findByRole('button', { name: 'Opciones de asistencia' }))

    const interruptor = screen.getByRole('switch', { name: 'Ocultar de mi actividad' })
    expect(interruptor).toHaveAttribute('aria-checked', 'false')
    await userEvent.click(interruptor)

    expect(AsistenciaService.ocultar).toHaveBeenCalledWith('e1', true)
    await waitFor(() => expect(screen.getByRole('switch', { name: 'Ocultar de mi actividad' })).toHaveAttribute('aria-checked', 'true'))
    expect(await screen.findByText('Este plan no aparece en tu actividad.')).toBeInTheDocument()
  })

  it('sin asistencia no hay menú de opciones', async () => {
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    await screen.findByRole('button', { name: 'Asistiré' })
    expect(screen.queryByRole('button', { name: 'Opciones de asistencia' })).toBeNull()
  })

  it('desmarcar con un clic en Vas', async () => {
    AsistenciaService.mia.mockResolvedValue({ voy: true, oculta: false })
    AsistenciaService.quitar.mockResolvedValue(null)
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    await userEvent.click(await botonListo(/Vas/))
    expect(await screen.findByRole('button', { name: 'Asistiré' })).toBeInTheDocument()
    expect(AsistenciaService.quitar).toHaveBeenCalledWith('e1')
  })

  describe('con un álbum de esta salida', () => {
    beforeEach(() => {
      AsistenciaService.mia.mockResolvedValue({ voy: true, oculta: false })
      AsistenciaService.quitar.mockResolvedValue(null)
      FototecaService.mia.mockReset().mockResolvedValue({ albumes: [{ id: 'a1', salida: { publicacionId: 'e1' } }] })
    })

    it('avisa antes de quitar y "Quitar igual" continúa (el aviso no bloquea)', async () => {
      renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
      await userEvent.click(await botonListo(/Vas/))
      const dialogo = await screen.findByRole('dialog', { name: 'Tenés un álbum de esta salida' })
      expect(dialogo).toHaveTextContent('las demás personas dejan de ver ese álbum')
      expect(AsistenciaService.quitar).not.toHaveBeenCalled()
      await userEvent.click(screen.getByRole('button', { name: 'Quitar igual' }))
      await waitFor(() => expect(AsistenciaService.quitar).toHaveBeenCalledWith('e1'))
    })

    it('cancelar el aviso conserva la asistencia', async () => {
      renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
      await userEvent.click(await botonListo(/Vas/))
      await screen.findByRole('dialog', { name: 'Tenés un álbum de esta salida' })
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
      expect(AsistenciaService.quitar).not.toHaveBeenCalled()
      expect(screen.getByRole('button', { name: /Vas/ })).toBeInTheDocument()
    })

    it('un álbum de otra salida no genera aviso', async () => {
      FototecaService.mia.mockResolvedValue({ albumes: [{ id: 'a2', salida: { publicacionId: 'otro' } }, { id: 'a3', salida: null }] })
      renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
      await userEvent.click(await botonListo(/Vas/))
      await waitFor(() => expect(AsistenciaService.quitar).toHaveBeenCalledWith('e1'))
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    it('si no se puede consultar la Fototeca quita igual', async () => {
      FototecaService.mia.mockRejectedValue(new Error('red'))
      renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
      await userEvent.click(await botonListo(/Vas/))
      await waitFor(() => expect(AsistenciaService.quitar).toHaveBeenCalledWith('e1'))
    })
  })
})

describe('BotonMeGusta', () => {
  it('muestra el conteo, alterna con aria-pressed y adopta el total del servidor', async () => {
    AsistenciaService.darMeGusta.mockResolvedValue({ meGusta: true, likes: 4 })
    renderEn(<BotonMeGusta evento={{ id: 'e1', likes: 3 }} />)
    const boton = await botonListo(/Me gusta/)
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    expect(boton).toHaveTextContent('3')

    await userEvent.click(boton)

    await waitFor(() => expect(screen.getByRole('button', { name: /Me gusta/ })).toHaveAttribute('aria-pressed', 'true'))
    expect(screen.getByRole('button', { name: /Me gusta/ })).toHaveTextContent('4')
  })

  it('sin sesión pide iniciar sesión y no llama a la API', async () => {
    autenticado = false
    renderEn(<BotonMeGusta evento={{ id: 'e1', likes: 3 }} />)
    await userEvent.click(screen.getByRole('button', { name: /Me gusta/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/login?redirect=/evento/e1')
    expect(AsistenciaService.darMeGusta).not.toHaveBeenCalled()
  })

  it('ante un error vuelve al estado anterior y avisa', async () => {
    AsistenciaService.darMeGusta.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    renderEn(<BotonMeGusta evento={{ id: 'e1', likes: 3 }} />)
    await userEvent.click(await botonListo(/Me gusta/))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Me gusta/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: /Me gusta/ })).toHaveTextContent('3')
  })
})

describe('AsistenciaEvento: un solo primario por vista', () => {
  it('"Asistiré" es siempre un botón secundario (el primario es la compra)', async () => {
    renderEn(<AsistenciaEvento evento={{ id: 'e1' }} />)
    const boton = await botonListo('Asistiré')
    expect(boton).toHaveClass('ui-boton--secundario')
    expect(boton).not.toHaveClass('ui-boton--primario')
  })
})
