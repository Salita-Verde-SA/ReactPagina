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
    lugarNombre: 'Club Uno', cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 20000 }, { nombre: 'VIP', precio: 32000 }],
  },
  xyz: {
    id: 'xyz', titulo: 'Fiesta Gratis', fechaEvento: '2026-12-10T20:00:00', horaEvento: '20:00', imagenPortada: '',
    cobraEntrada: false, tiposEntrada: [{ nombre: 'General', precio: 0 }],
  },
}

const anchoOriginal = window.innerWidth
const fijarAncho = (px) => Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: px })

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
  fijarAncho(1280)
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
  fijarAncho(anchoOriginal)
})

const linea = (nombreTipo) => screen.getByText(nombreTipo, { selector: '.linea-entrada__nombre' }).closest('.linea-entrada')

describe('Carrito: ítems reales del carrito local', () => {
  it('lista el título real del evento y, por cada tipo, su cantidad y su precio unitario', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    renderCarrito()
    expect(await screen.findByRole('heading', { name: 'Noche Techno' })).toBeInTheDocument()
    expect(obtenerEvento).toHaveBeenCalledWith('abc', expect.anything())
    const fila = linea('VIP')
    expect(within(fila).getByRole('status')).toHaveTextContent('2')
    expect(fila.textContent).toMatch(/\$32\.000 c\/u/)
    expect(screen.queryByText(/SANTIAGO MOTORIZADO|SELECTRO/i)).toBeNull()
  })

  it('el recibo suma con los precios reales: una línea por tipo y el total grande', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const recibo = document.getElementById('resumenFactura')
    expect(within(recibo).getByText('2 × VIP')).toBeInTheDocument()
    expect(within(recibo).getByText('1 × General')).toBeInTheDocument()
    expect(document.getElementById('totalFactura').textContent).toBe('$84.000')
  })

  it('un evento gratuito muestra "Gratis"', async () => {
    agregar({ publicacionId: 'xyz', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Fiesta Gratis' })
    expect(screen.getAllByText(/Gratis/).length).toBeGreaterThan(1)
    expect(document.getElementById('totalFactura').textContent).toBe('$0')
  })

  it('carrito vacío: muestra el mensaje y no consulta eventos', async () => {
    renderCarrito()
    expect(await screen.findByText(/Tu carrito está más vacío que un boliche a las 22/)).toBeInTheDocument()
    expect(obtenerEvento).not.toHaveBeenCalled()
  })

  it('si localStorage falla se comporta como vacío y no se rompe', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    renderCarrito()
    expect(await screen.findByText(/Tu carrito está más vacío que un boliche a las 22/)).toBeInTheDocument()
  })

  it('un evento que ya no existe es un aviso plano, queda fuera del total y se puede quitar', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    agregar({ publicacionId: 'borrado', tipoEntrada: 'General', cantidad: 3 })
    renderCarrito()
    expect(await screen.findByText('Un evento ya no está disponible')).toBeInTheDocument()
    expect(document.getElementById('totalFactura').textContent).toBe('$32.000')
    expect(screen.getByText('Lo quitamos del total. Podés sacarlo del carrito.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Quitar' }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 }])
    expect(screen.queryByText('Un evento ya no está disponible')).toBeNull()
  })

  it('si solo hay un evento que no existe, quitarlo deja el carrito vacío', async () => {
    agregar({ publicacionId: 'borrado', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar' }))
    expect(leer()).toEqual([])
    expect(await screen.findByText(/Tu carrito está más vacío que un boliche a las 22/)).toBeInTheDocument()
  })
})

describe('Carrito: talón por evento', () => {
  it('la cabecera lleva foto con alt, título, fecha con hora y lugar', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    const { container } = renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const t = screen.getByRole('group', { name: 'Noche Techno' })
    expect(t).toHaveClass('ui-talon--corte')
    expect(within(t).getByRole('img', { name: 'Noche Techno' })).toBeInTheDocument()
    expect(within(t).getByText(/Sáb 5 dic, 22:00/)).toBeInTheDocument()
    expect(container.querySelector('.carrito-talon__lugar')).toHaveTextContent('Club Uno')
    // el corte perforado separa la cabecera de las líneas
    expect(container.querySelector('.talon-carrito__corte')).toHaveAttribute('aria-hidden', 'true')
  })

  it('"Quitar {evento} del carrito" borra todos sus tipos y recalcula el total', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 })
    agregar({ publicacionId: 'xyz', tipoEntrada: 'General', cantidad: 2 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Quitar Noche Techno del carrito' }))
    expect(leer()).toEqual([{ publicacionId: 'xyz', tipoEntrada: 'General', cantidad: 2 }])
    expect(screen.queryByRole('heading', { name: 'Noche Techno' })).toBeNull()
    expect(document.getElementById('totalFactura').textContent).toBe('$0')
  })

  it('el contador suma y resta; en 1 el − quita la línea', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Sumar una VIP' }))
    expect(leer()).toContainEqual({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    await userEvent.click(screen.getByRole('button', { name: 'Quitar una VIP' }))
    expect(leer()).toContainEqual({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    await userEvent.click(screen.getByRole('button', { name: 'Quitar una VIP' }))
    expect(leer()).toEqual([{ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 }])
    expect(screen.queryByText('VIP', { selector: '.linea-entrada__nombre' })).toBeNull()
  })

  it('quitar la última línea quita el evento', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Quitar una General' }))
    expect(leer()).toEqual([])
    expect(screen.queryByRole('group', { name: 'Noche Techno' })).toBeNull()
    expect(await screen.findByText(/Tu carrito está más vacío que un boliche a las 22/)).toBeInTheDocument()
  })

  it('cada línea muestra su subtotal', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 3 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(linea('General').querySelector('.linea-entrada__subtotal')).toHaveTextContent('$60.000')
  })
})

describe('Carrito: recibo y CTA talón', () => {
  it('en escritorio el CTA "Continuar" vive dentro del recibo y resume el siguiente paso, sin haz', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    const { container } = renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const recibo = document.getElementById('resumenFactura')
    const cta = within(recibo).getByRole('button', { name: 'Continuar al paso Envío' })
    expect(within(cta).getByText('Siguiente paso')).toBeInTheDocument()
    expect(within(cta).getByText('Continuar')).toBeInTheDocument()
    expect(container.querySelector('.ui-haz')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Resumen y continuar' })).toBeNull()
  })

  it('en celular una barra fija lleva la cantidad, el total y "Continuar"; el recibo no repite el botón', async () => {
    fijarAncho(390)
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 2 })
    agregar({ publicacionId: 'abc', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const barra = screen.getByRole('region', { name: 'Resumen y continuar' })
    const cta = within(barra).getByRole('button', { name: 'Continuar al paso Envío' })
    expect(within(cta).getByText('3 entradas')).toBeInTheDocument()
    expect(within(barra).getAllByText('$84.000').length).toBeGreaterThan(0)
    expect(within(document.getElementById('resumenFactura')).queryByRole('button')).toBeNull()
  })

  it('el CTA avanza a Envío en ambos anchos', async () => {
    fijarAncho(390)
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Continuar al paso Envío' }))
    expect(screen.getByText('Envío', { selector: '.ui-pasos__etiqueta' }).closest('li')).toHaveAttribute('aria-current', 'step')
    // fuera del paso Orden la barra no se muestra
    expect(screen.queryByRole('region', { name: 'Resumen y continuar' })).toBeNull()
  })

  it('sin entradas válidas no hay CTA (solo eventos que no existen)', async () => {
    agregar({ publicacionId: 'borrado', tipoEntrada: 'General', cantidad: 1 })
    renderCarrito()
    await screen.findByText('Un evento ya no está disponible')
    expect(screen.queryByRole('button', { name: /Continuar al paso/ })).toBeNull()
  })
})

describe('Carrito: pago próximamente', () => {
  it('el paso de pago figura como pendiente y no es navegable', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    const pago = screen.getByText('Pago', { selector: '.ui-pasos__etiqueta' }).closest('li')
    expect(pago).toHaveClass('ui-pasos__item--pendiente')
    expect(within(pago).queryByRole('button')).toBeNull()
  })

  it('en la confirmación el botón de pagar está deshabilitado y avisa que los pagos llegan pronto', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Continuar al paso Envío' }))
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

describe('Carrito: pasos y estados del sistema', () => {
  it('tiene un único h1 "Tu carrito" y los pasos Orden, Envío, Confirmación y Pago', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu carrito')
    const pasos = [...document.querySelectorAll('.ui-pasos__etiqueta')].map((n) => n.textContent)
    expect(pasos).toEqual(['Orden', 'Envío', 'Confirmación', 'Pago'])
  })

  it('al avanzar a Envío, ese paso es el actual y Orden queda completado', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getByText('Orden', { selector: '.ui-pasos__etiqueta' }).closest('li')).toHaveAttribute('aria-current', 'step')
    await userEvent.click(screen.getByRole('button', { name: 'Continuar al paso Envío' }))
    const envio = screen.getByText('Envío', { selector: '.ui-pasos__etiqueta' }).closest('li')
    expect(envio).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Orden', { selector: '.ui-pasos__etiqueta' }).closest('li')).toHaveTextContent(/completado/i)
  })

  it('carrito vacío: estado vacío con un único enlace a /buscar', async () => {
    renderCarrito()
    await screen.findByText(/más vacío que un boliche a las 22/)
    const enlace = screen.getByRole('link', { name: 'Buscar eventos' })
    expect(enlace).toHaveAttribute('href', '/buscar')
    expect(document.querySelectorAll('.ui-estado-vacio a')).toHaveLength(1)
  })

  it('con entradas ofrece seguir buscando eventos', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    expect(screen.getByRole('link', { name: 'Seguir buscando eventos' })).toHaveAttribute('href', '/buscar')
  })

  it('mientras carga muestra un esqueleto anunciado', async () => {
    obtenerEvento.mockImplementation(() => new Promise(() => {}))
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    expect(await screen.findByRole('status', { name: /Cargando carrito/ })).toBeInTheDocument()
  })

  it('las imágenes de los eventos tienen alt', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    for (const img of document.querySelectorAll('img')) expect(img).toHaveAttribute('alt')
    expect(screen.getByRole('img', { name: 'Noche Techno' })).toBeInTheDocument()
  })

  it('el correo del envío es obligatorio: sin correo no avanza y marca el campo', async () => {
    agregar({ publicacionId: 'abc', tipoEntrada: 'VIP', cantidad: 1 })
    renderCarrito()
    await screen.findByRole('heading', { name: 'Noche Techno' })
    await userEvent.click(screen.getByRole('button', { name: 'Continuar al paso Envío' }))
    document.getElementById('correo-principal').removeAttribute('required')
    await userEvent.click(screen.getByRole('button', { name: /Continuar a Confirmación/ }))
    expect(document.getElementById('correo-principal')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Envío', { selector: '.ui-pasos__etiqueta' }).closest('li')).toHaveAttribute('aria-current', 'step')
  })
})

