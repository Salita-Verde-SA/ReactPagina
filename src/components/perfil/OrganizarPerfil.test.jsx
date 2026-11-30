import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

/** Mueve "Próximas salidas" una posición abajo con el teclado desde su asa. */
async function moverPrimeroAbajo() {
  const asa = await screen.findByRole('button', { name: 'Reordenar Próximas salidas' })
  asa.focus()
  await userEvent.keyboard(' {ArrowDown} ')
}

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

  it('cada fila tiene un asa para reordenar y ya no hay botones de subir ni bajar', async () => {
    renderHoja()
    await screen.findByRole('heading', { level: 3, name: 'Fui' })
    for (const nombre of ['Próximas salidas', 'Fui', 'Fototeca']) {
      expect(screen.getByRole('button', { name: `Reordenar ${nombre}` })).toBeInTheDocument()
    }
    expect(screen.queryByRole('button', { name: /^(Subir|Bajar) / })).toBeNull()
  })

  it('con el teclado desde el asa: Espacio toma, flecha mueve, Espacio suelta, y se anuncia', async () => {
    renderHoja()
    const asa = await screen.findByRole('button', { name: 'Reordenar Próximas salidas' })
    asa.focus()
    await userEvent.keyboard(' ')
    expect(screen.getByRole('status')).toHaveTextContent('Elemento tomado, posición 1 de 7')
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('status')).toHaveTextContent('Movido a la posición 2 de 7')
    await userEvent.keyboard(' ')
    expect(titulosEnLista().slice(0, 2)).toEqual(['Fui', 'Próximas salidas'])
    expect(screen.getByRole('status')).toHaveTextContent('Soltado en la posición 2 de 7')
  })

  it('Escape cancela y deja el orden como estaba', async () => {
    renderHoja()
    const asa = await screen.findByRole('button', { name: 'Reordenar Fui' })
    asa.focus()
    await userEvent.keyboard(' {ArrowDown}{ArrowDown}{Escape}')
    expect(titulosEnLista()[1]).toBe('Fui')
    expect(screen.getByRole('status')).toHaveTextContent('Movimiento cancelado')
  })

  it('arrastrando el asa con el puntero cambia el orden', async () => {
    renderHoja()
    await screen.findByRole('heading', { level: 3, name: 'Fui' })
    screen.getAllByRole('listitem').forEach((li, i) => {
      li.getBoundingClientRect = () => ({ top: i * 50, bottom: i * 50 + 50, height: 50, left: 0, right: 300, width: 300, x: 0, y: i * 50 })
    })
    const asa = screen.getByRole('button', { name: 'Reordenar Próximas salidas' })
    asa.setPointerCapture = vi.fn()
    fireEvent.pointerDown(asa, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: 5, clientY: 25 })
    fireEvent.pointerMove(asa, { pointerId: 1, pointerType: 'mouse', clientX: 5, clientY: 80 })
    fireEvent.pointerUp(asa, { pointerId: 1, pointerType: 'mouse' })
    expect(titulosEnLista().slice(0, 2)).toEqual(['Fui', 'Próximas salidas'])
  })

  it('"Guardar" envía el orden y la visibilidad, avisa, recarga y cierra', async () => {
    PerfilSeccionesService.guardar.mockResolvedValue({ secciones: [] })
    const { onCerrar, onGuardado } = renderHoja()
    await moverPrimeroAbajo()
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
    await moverPrimeroAbajo()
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
