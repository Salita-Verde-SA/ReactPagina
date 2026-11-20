import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({
  apiFetch: vi.fn(),
  construirUrl: (ruta) => `/api${ruta}`,
}))
vi.mock('../services/eventosService', () => ({ obtenerEvento: vi.fn() }))

import { apiFetch } from '../services/api'
import { obtenerEvento } from '../services/eventosService'
import { agregar, leer } from '../services/carritoLocal'
import { ModalContext } from '../context/ModalContext'
import Carrito from './Carrito'

const eventos = {
  abc: {
    id: 'abc', titulo: 'Noche Techno', fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00', imagenPortada: '/img/Generos/TECHNO.jpg',
    cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 20000 }, { nombre: 'VIP', precio: 32000 }],
  },
  xyz: {
    id: 'xyz', titulo: 'Fiesta Gratis', fechaEvento: '2026-12-10T20:00:00', horaEvento: '20:00', imagenPortada: '',
    cobraEntrada: false, tiposEntrada: [{ nombre: 'General', precio: 0 }],
  },
}

function renderCarrito() {
  return render(
    <ModalContext.Provider value={{ showModal: vi.fn(), hideModal: vi.fn() }}>
      <MemoryRouter>
        <Carrito />
      </MemoryRouter>
    </ModalContext.Provider>
  )
}

beforeEach(() => {
  localStorage.clear()
  apiFetch.mockReset()
  obtenerEvento.mockReset().mockImplementation(async (id) => {
    if (eventos[id]) return eventos[id]
    const error = new Error('Evento no encontrado')
    error.status = 404
    throw error
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Carrito: ítems reales del carrito local', () => {
  it('lista el título real del evento y el tipo/cantidad agregados', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    renderCarrito()
    expect(await screen.findByRole('heading', { name: 'Noche Techno' })).toBeInTheDocument()
    expect(obtenerEvento).toHaveBeenCalledWith('abc', expect.anything())
    const fila = screen.getByText(/VIP/, { selector: 'h4.tipo-ticket' }).closest('.opciones-tickets')
    expect(within(fila).getByText('2')).toBeInTheDocument()
    expect(fila.textContent).toMatch(/32\.000/)
    expect(screen.queryByText(/SANTIAGO MOTORIZADO|SELECTRO/i)).toBeNull()
  })

  it('resume el total con los precios reales y no incluye ítems sin entradas', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(document.getElementById('totalFactura').textContent).toMatch(/84\.000/)
    expect(document.getElementById('cantidadTotal').textContent).toBe('3')
  })

  it('un evento gratuito muestra "Gratis"', async () => {
    agregar({ publicacionId: 'xyz', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Fiesta Gratis' })
    expect(screen.getAllByText(/Gratis/).length).toBeGreaterThan(1)
  })

  it('carrito vacío: muestra el mensaje y no consulta eventos', async () => {
    renderCarrito()
    expect(await screen.findByText(/Tu carrito está vacío/)).toBeInTheDocument()
    expect(obtenerEvento).not.toHaveBeenCalled()
  })

  it('si localStorage falla se comporta como vacío y no se rompe', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    renderCarrito()
    expect(await screen.findByText(/Tu carrito está vacío/)).toBeInTheDocument()
  })

  it('un evento que ya no existe se marca como no disponible y se puede quitar', async () => {
    agregar({ publicacionId: 'borrado', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    expect(await screen.findByText(/ya no está disponible/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Quitar/ }))
    expect(leer()).toEqual([])
    expect(await screen.findByText(/Tu carrito está vacío/)).toBeInTheDocument()
  })
})

describe('Carrito: cantidades', () => {
  it('+ suma y - resta en el carrito local; en 1 el - quita el ítem', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: '+' }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 }])
    await userEvent.click(screen.getByRole('button', { name: '-' }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 }])
    await userEvent.click(screen.getByRole('button', { name: '-' }))
    expect(leer()).toEqual([])
  })
})

describe('Carrito: pago próximamente', () => {
  it('el paso de pago está deshabilitado con "Próximamente"', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const pago = screen.getByRole('button', { name: /^Pago Próximamente$/ })
    expect(pago).toBeDisabled()
    expect(pago.textContent).toMatch(/Próximamente/)
  })

  it('en la confirmación el botón de pagar está deshabilitado y avisa que los pagos llegan pronto', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: /Siguiente/ }))
    await userEvent.type(document.getElementById('correo-principal'), 'a@b.com')
    await userEvent.click(screen.getByRole('button', { name: /Continuar a Confirmación/ }))
    const boton = document.getElementById('boton-confirmar')
    expect(boton).toBeDisabled()
    expect(boton.textContent).toMatch(/Pagos próximamente/)
  })

  it('nunca llama a /pagos/process_payment ni carga el SDK de Mercado Pago', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await waitFor(() => expect(obtenerEvento).toHaveBeenCalled())
    expect(apiFetch).not.toHaveBeenCalled()
    expect(document.getElementById('mp-sdk')).toBeNull()
    expect(document.getElementById('cardPaymentBrick_container')).toBeNull()
  })
})
