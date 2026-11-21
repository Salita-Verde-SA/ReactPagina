import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../services/UserService', () => ({
  UserService: {
    privacidad: vi.fn(), cambiarPrivacidad: vi.fn(), solicitudesRecibidas: vi.fn(), bloqueados: vi.fn(), desbloquear: vi.fn(),
  },
}))

import { UserService } from '../services/UserService'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'
import Privacidad from './Privacidad'

const privacidad = (extra = {}) => ({ privada: true, audienciaActividad: 'AMIGOS', cantidadSeleccion: 0, ...extra })
const pendientes = (n) => ({ contenido: [], pagina: 0, tamanio: 1, totalElementos: n, totalPaginas: n })

function renderPagina() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <ConfirmarProvider>
          <Privacidad />
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.privacidad.mockResolvedValue(privacidad())
  UserService.solicitudesRecibidas.mockResolvedValue(pendientes(0))
  UserService.bloqueados.mockResolvedValue({ contenido: [], pagina: 0, totalPaginas: 0 })
})

describe('Privacidad', () => {
  it('tiene un único h1, el interruptor "Cuenta privada" y su explicación', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: 'Privacidad' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Cuenta privada' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/Solo los seguidores que apruebes ven tus seguidores y a quién seguís/)).toBeInTheDocument()
    expect(screen.getByText(/Tu foto, nombre y usuario siempre son visibles/)).toBeInTheDocument()
  })

  it('muestra el grupo "¿Quién puede ver a dónde voy?" con las cuatro opciones y la actual marcada', async () => {
    renderPagina()
    const grupo = await screen.findByRole('radiogroup', { name: '¿Quién puede ver a dónde voy?' })
    const opciones = within(grupo).getAllByRole('radio')
    expect(opciones.map((o) => o.getAttribute('aria-label') ?? o.closest('label')?.textContent)).toHaveLength(4)
    expect(within(grupo).getByRole('radio', { name: /Mis amigos/ })).toBeChecked()
    expect(within(grupo).getByText('Personas que seguís y te siguen.')).toBeInTheDocument()
    expect(within(grupo).getByText('Solo las personas de tu lista.')).toBeInTheDocument()
    expect(within(grupo).getByText('Solo vos.')).toBeInTheDocument()
  })

  it('el texto de "Todos" depende de si la cuenta es privada o pública', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ privada: true }))
    const { unmount } = renderPagina()
    expect(await screen.findByText('Todos tus seguidores aprobados.')).toBeInTheDocument()
    unmount()

    UserService.privacidad.mockResolvedValue(privacidad({ privada: false }))
    renderPagina()
    expect(await screen.findByText('Cualquier persona con cuenta en Rumble.')).toBeInTheDocument()
  })

  it('cambiar la audiencia se guarda al instante y se anuncia "Guardado"', async () => {
    UserService.cambiarPrivacidad.mockResolvedValue(privacidad({ audienciaActividad: 'NADIE' }))
    renderPagina()

    await userEvent.click(await screen.findByRole('radio', { name: /Nadie/ }))

    await waitFor(() => expect(UserService.cambiarPrivacidad).toHaveBeenCalledWith({ audienciaActividad: 'NADIE' }))
    expect(screen.getByRole('radio', { name: /Nadie/ })).toBeChecked()
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
  })

  it('si falla el guardado vuelve a la opción anterior y avisa', async () => {
    UserService.cambiarPrivacidad.mockRejectedValue(Object.assign(new Error('No se pudo guardar'), { status: 400 }))
    renderPagina()

    await userEvent.click(await screen.findByRole('radio', { name: /Nadie/ }))

    expect(await screen.findByText('No se pudo guardar')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Mis amigos/ })).toBeChecked()
  })

  it('pasar a privada no pide confirmación', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ privada: false }))
    UserService.cambiarPrivacidad.mockResolvedValue(privacidad({ privada: true }))
    renderPagina()

    await userEvent.click(await screen.findByRole('switch', { name: 'Cuenta privada' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(UserService.cambiarPrivacidad).toHaveBeenCalledWith({ privada: true }))
  })

  it('pasar a pública sin solicitudes pendientes cambia directo', async () => {
    UserService.cambiarPrivacidad.mockResolvedValue(privacidad({ privada: false, solicitudesAceptadas: 0 }))
    renderPagina()

    await userEvent.click(await screen.findByRole('switch', { name: 'Cuenta privada' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(UserService.cambiarPrivacidad).toHaveBeenCalledWith({ privada: false }))
    expect(await screen.findByText('Cualquier persona con cuenta en Rumble.')).toBeInTheDocument()
  })

  it('pasar a pública con N pendientes pide confirmación "Se aceptarán N solicitudes"', async () => {
    UserService.solicitudesRecibidas.mockResolvedValue(pendientes(3))
    UserService.cambiarPrivacidad.mockResolvedValue(privacidad({ privada: false, solicitudesAceptadas: 3 }))
    renderPagina()

    await userEvent.click(await screen.findByRole('switch', { name: 'Cuenta privada' }))
    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent('Se aceptarán 3 solicitudes')
    expect(UserService.cambiarPrivacidad).not.toHaveBeenCalled()

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Hacer pública' }))
    await waitFor(() => expect(UserService.cambiarPrivacidad).toHaveBeenCalledWith({ privada: false }))
    expect(await screen.findByText(/Se aceptaron 3 solicitudes/)).toBeInTheDocument()
  })

  it('con una sola pendiente el texto va en singular', async () => {
    UserService.solicitudesRecibidas.mockResolvedValue(pendientes(1))
    renderPagina()
    await userEvent.click(await screen.findByRole('switch', { name: 'Cuenta privada' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Se aceptará 1 solicitud')
  })

  it('cancelar la confirmación deja la cuenta privada y no llama al servidor', async () => {
    UserService.solicitudesRecibidas.mockResolvedValue(pendientes(2))
    renderPagina()

    await userEvent.click(await screen.findByRole('switch', { name: 'Cuenta privada' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancelar' }))

    expect(UserService.cambiarPrivacidad).not.toHaveBeenCalled()
    expect(screen.getByRole('switch', { name: 'Cuenta privada' })).toHaveAttribute('aria-checked', 'true')
  })

  it('"Personas que elijo" ofrece elegir personas con el contador y avisa si la lista está vacía', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ audienciaActividad: 'SELECCION', cantidadSeleccion: 0 }))
    renderPagina()

    const enlace = await screen.findByRole('link', { name: /Elegir personas \(0\)/ })
    expect(enlace).toHaveAttribute('href', '/configuracion/privacidad/personas')
    expect(screen.getByText('Nadie va a ver tu actividad hasta que elijas a alguien')).toBeInTheDocument()
  })

  it('con personas elegidas no muestra el aviso de lista vacía', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ audienciaActividad: 'SELECCION', cantidadSeleccion: 4 }))
    renderPagina()
    expect(await screen.findByRole('link', { name: /Elegir personas \(4\)/ })).toBeInTheDocument()
    expect(screen.queryByText(/Nadie va a ver tu actividad/)).not.toBeInTheDocument()
  })

  it('si no se puede cargar la privacidad muestra un aviso con reintento', async () => {
    UserService.privacidad.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 500 }))
    renderPagina()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    UserService.privacidad.mockResolvedValue(privacidad())
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('switch', { name: 'Cuenta privada' })).toBeInTheDocument()
  })
})

describe('Estado de actividad', () => {
  it('ofrece "Mostrar mi estado de actividad" activado por defecto con la explicación de la reciprocidad', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ mostrarEstadoActividad: true }))
    renderPagina()
    const interruptor = await screen.findByRole('switch', { name: 'Mostrar mi estado de actividad' })
    expect(interruptor).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/Si lo desactivás, tampoco ves el de los demás/)).toBeInTheDocument()
    expect(screen.getByText(/Solo lo ven tus amigos/)).toBeInTheDocument()
  })

  it('apagarlo se guarda al instante con solo ese campo', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ mostrarEstadoActividad: true }))
    UserService.cambiarPrivacidad.mockResolvedValue(privacidad({ mostrarEstadoActividad: false }))
    renderPagina()

    await userEvent.click(await screen.findByRole('switch', { name: 'Mostrar mi estado de actividad' }))

    await waitFor(() => expect(UserService.cambiarPrivacidad).toHaveBeenCalledWith({ mostrarEstadoActividad: false }))
    expect(screen.getByRole('switch', { name: 'Mostrar mi estado de actividad' })).toHaveAttribute('aria-checked', 'false')
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
  })

  it('si falla vuelve a mostrarse activado y avisa', async () => {
    UserService.privacidad.mockResolvedValue(privacidad({ mostrarEstadoActividad: true }))
    UserService.cambiarPrivacidad.mockRejectedValue(Object.assign(new Error('No se pudo guardar'), { status: 500 }))
    renderPagina()

    await userEvent.click(await screen.findByRole('switch', { name: 'Mostrar mi estado de actividad' }))

    expect(await screen.findByText(/servidor|No se pudo guardar/)).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Mostrar mi estado de actividad' })).toHaveAttribute('aria-checked', 'true')
  })

  it('un servidor viejo sin el campo se trata como activado', async () => {
    renderPagina()
    expect(await screen.findByRole('switch', { name: 'Mostrar mi estado de actividad' })).toHaveAttribute('aria-checked', 'true')
  })
})
