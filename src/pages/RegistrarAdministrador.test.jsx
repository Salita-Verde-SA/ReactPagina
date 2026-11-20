import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ apiFetch: vi.fn() }))
vi.mock('../context/ModalContext', async () => {
  const React = await import('react')
  return { ModalContext: React.createContext(null) }
})

const validarSesion = vi.fn()
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ validarSesion }),
}))

import { apiFetch } from '../services/api'
import { ModalContext } from '../context/ModalContext'
import RegistrarAdministrador from './RegistrarAdministrador'

const orden = []
const showModal = vi.fn((...args) => orden.push(['showModal', args[0]]))

function respuesta(datos, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(datos) })
}

function campo(container, nombre) {
  return container.querySelector(`[name="${nombre}"]`)
}

function escribir(container, nombre, valor) {
  fireEvent.change(campo(container, nombre), { target: { value: valor } })
}

function archivo(container, nombre, tipo = 'image/png') {
  const file = new File(['x'], `${nombre}.png`, { type: tipo })
  fireEvent.change(campo(container, nombre), { target: { files: [file] } })
}

async function completarFormulario(container) {
  escribir(container, 'nombre', 'Beto')
  escribir(container, 'apellido', 'Gomez')
  escribir(container, 'dni', '30111222')
  escribir(container, 'fechaNacimiento', '1980-01-01')
  archivo(container, 'dniFrente')
  archivo(container, 'dniDorso')
  fireEvent.click(screen.getByText('Siguiente'))

  escribir(container, 'nombreOrganizacion', 'Boliche X')
  escribir(container, 'cuit', '20301112223')
  const rubro = campo(container, 'rubro')
  fireEvent.change(rubro, { target: { value: rubro.querySelectorAll('option')[1].value } })
  archivo(container, 'constanciaAfipImg')
  escribir(container, 'direccionLugar', 'Calle 123')
  archivo(container, 'comprobanteLugar', 'application/pdf')
  fireEvent.click(screen.getByText('Siguiente'))

  escribir(container, 'email', 'beto@mail.com')
  escribir(container, 'celular', '2615550000')
  fireEvent.click(screen.getByText('Siguiente'))

  escribir(container, 'username', 'beto')
  escribir(container, 'password', '12345678')
  escribir(container, 'confirmPassword', '12345678')
  fireEvent.click(await screen.findByText('Enviar solicitud'))
}

function renderPagina() {
  return render(
    <MemoryRouter>
      <ModalContext.Provider value={{ showModal, hideModal: vi.fn() }}>
        <RegistrarAdministrador />
      </ModalContext.Provider>
    </MemoryRouter>
  )
}

describe('RegistrarAdministrador: sesión completa tras registrar un gerente', () => {
  beforeEach(() => {
    apiFetch.mockReset()
    validarSesion.mockReset()
    showModal.mockClear()
    orden.length = 0
    validarSesion.mockImplementation(async () => {
      orden.push(['validarSesion'])
    })
  })

  it('invoca validarSesion después de las subidas y antes de mostrar el modal que navega al panel', async () => {
    apiFetch.mockImplementation((ruta) => {
      if (ruta === '/auth/register-admin') {
        return respuesta({ exito: true, usuario: { id: 'u1', administradorId: 'a1', lugarPrincipalId: 'l1' } })
      }
      orden.push(['subida', ruta])
      return respuesta({}, true)
    })
    const { container } = renderPagina()

    await completarFormulario(container)

    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(validarSesion).toHaveBeenCalledTimes(1)
    const posiciones = orden.map(([tipo]) => tipo)
    expect(posiciones.indexOf('validarSesion')).toBeGreaterThan(posiciones.lastIndexOf('subida'))
    expect(posiciones.indexOf('validarSesion')).toBeLessThan(posiciones.indexOf('showModal'))
    expect(apiFetch).toHaveBeenCalledWith('/administradores/a1/dni-frente', expect.anything())
    expect(apiFetch).toHaveBeenCalledWith('/lugares/l1/comprobante-domicilio', expect.anything())
  })

  it('si el registro falla no recarga la sesión y muestra el mensaje del servidor', async () => {
    apiFetch.mockImplementation(() => respuesta({ mensaje: 'El CUIT ya está registrado' }, false))
    const { container } = renderPagina()

    await completarFormulario(container)

    await waitFor(() => expect(showModal).toHaveBeenCalled())
    expect(showModal.mock.calls[0][1]).toBe('El CUIT ya está registrado')
    expect(validarSesion).not.toHaveBeenCalled()
  })
})
