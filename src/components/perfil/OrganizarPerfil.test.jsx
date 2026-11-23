import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/perfilSeccionesService', () => ({
  PerfilSeccionesService: { configuracion: vi.fn(), guardar: vi.fn() },
}))

import { PerfilSeccionesService } from '../../services/perfilSeccionesService'
import { ToastProvider } from '../feedback/Toast'
import { porDefecto } from '../../utils/seccionesPerfil'
import OrganizarPerfil from './OrganizarPerfil'

function renderHoja(props) {
  const onCerrar = vi.fn()
  const onGuardado = vi.fn()
  render(
    <MemoryRouter>
      <ToastProvider>
        <OrganizarPerfil onCerrar={onCerrar} onGuardado={onGuardado} {...props} />
      </ToastProvider>
    </MemoryRouter>
  )
  return { onCerrar, onGuardado }
}

const titulosEnLista = () => screen.getAllByRole('listitem').map((li) => within(li).getByRole('heading', { level: 3 }).textContent)

beforeEach(() => {
  Object.values(PerfilSeccionesService).forEach((fn) => fn.mockReset())
  PerfilSeccionesService.configuracion.mockResolvedValue({ secciones: porDefecto() })
})

describe('OrganizarPerfil', () => {
  it('lista las siete secciones en el orden guardado, con "Mostrar" según su visibilidad', async () => {
    renderHoja()
    await screen.findByRole('heading', { level: 3, name: 'Próximas salidas' })
    expect(titulosEnLista()).toEqual([
      'Próximas salidas', 'Fui', 'Lugares que sigo', 'Lugares donde más fui', 'Salidas que me gustan', 'Mis géneros', 'Fototeca',
    ])
    expect(screen.getByRole('switch', { name: 'Mostrar Próximas salidas' })).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Mostrar Mis géneros' })).not.toBeChecked()
  })

  it('bajar mueve la sección, la anuncia y conserva el foco en el mismo botón', async () => {
    renderHoja()
    const bajar = await screen.findByRole('button', { name: 'Bajar Próximas salidas' })
    bajar.focus()
    await userEvent.click(bajar)
    expect(titulosEnLista().slice(0, 2)).toEqual(['Fui', 'Próximas salidas'])
    expect(screen.getByRole('status')).toHaveTextContent('Próximas salidas, posición 2 de 7')
    expect(screen.getByRole('button', { name: 'Bajar Próximas salidas' })).toHaveFocus()
  })

  it('el primero no sube, el último no baja y si el movimiento llega al borde el foco pasa al botón opuesto', async () => {
    renderHoja()
    await screen.findByRole('heading', { level: 3, name: 'Fui' })
    expect(screen.getByRole('button', { name: 'Subir Próximas salidas' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar Fototeca' })).toBeDisabled()
    const subir = screen.getByRole('button', { name: 'Subir Fui' })
    subir.focus()
    await userEvent.click(subir)
    expect(titulosEnLista()[0]).toBe('Fui')
    expect(screen.getByRole('button', { name: 'Subir Fui' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar Fui' })).toHaveFocus()
  })

  it('"Guardar" envía el orden y la visibilidad, avisa, recarga y cierra', async () => {
    PerfilSeccionesService.guardar.mockResolvedValue({ secciones: [] })
    const { onCerrar, onGuardado } = renderHoja()
    await userEvent.click(await screen.findByRole('button', { name: 'Bajar Próximas salidas' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Mostrar Fui' }))
    await userEvent.click(screen.getByRole('switch', { name: 'Mostrar Mis géneros' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(PerfilSeccionesService.guardar).toHaveBeenCalledTimes(1))
    const enviado = PerfilSeccionesService.guardar.mock.calls[0][0]
    expect(enviado.map((s) => s.tipo).slice(0, 2)).toEqual(['FUI', 'PROXIMAS'])
    expect(enviado.find((s) => s.tipo === 'FUI').visible).toBe(false)
    expect(enviado.find((s) => s.tipo === 'MIS_GENEROS').visible).toBe(true)
    await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    expect(onGuardado).toHaveBeenCalled()
    expect(await screen.findByText('Listo, tu perfil quedó ordenado.')).toBeInTheDocument()
  })

  it('"Restablecer" vuelve al orden por defecto sin enviar nada', async () => {
    const { onCerrar } = renderHoja()
    await userEvent.click(await screen.findByRole('button', { name: 'Bajar Próximas salidas' }))
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer' }))
    expect(titulosEnLista()[0]).toBe('Próximas salidas')
    expect(PerfilSeccionesService.guardar).not.toHaveBeenCalled()
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('un error al guardar muestra una alerta y deja la hoja abierta', async () => {
    PerfilSeccionesService.guardar.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    const { onCerrar, onGuardado } = renderHoja()
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
    expect(onGuardado).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
  })

  it('si no carga la configuración muestra una alerta y no permite guardar', async () => {
    PerfilSeccionesService.configuracion.mockRejectedValue(Object.assign(new Error('x'), { status: 500 }))
    renderHoja()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull()
  })

  it('aclara que ocultar una sección no reemplaza la audiencia de actividad y enlaza a Privacidad', async () => {
    renderHoja()
    await screen.findByRole('heading', { level: 3, name: 'Fui' })
    expect(screen.getByText(/no cambia quién puede ver tu actividad/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a Privacidad' })).toHaveAttribute('href', '/configuracion/privacidad')
  })
})
