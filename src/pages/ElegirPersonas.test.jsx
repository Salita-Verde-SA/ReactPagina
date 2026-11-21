import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../services/UserService', () => ({
  UserService: { candidatos: vi.fn(), guardarSeleccion: vi.fn(), privacidad: vi.fn() },
}))

import { UserService } from '../services/UserService'
import { ConfirmarProvider } from '../components/feedback/Confirmar'
import { ToastProvider } from '../components/feedback/Toast'
import ElegirPersonas from './ElegirPersonas'

const cand = (id, extra = {}) => ({
  id, username: `u${id}`, nombre: `Persona${id}`, apellido: '', fotoPerfil: '', privada: false,
  seleccionado: false, amigo: false, ...extra,
})
const pagina = (contenido, pag = 0, total = 1) => ({ contenido, pagina: pag, tamanio: 20, totalElementos: contenido.length, totalPaginas: total })

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={['/configuracion/privacidad/personas']}>
      <ToastProvider>
        <ConfirmarProvider>
          <Routes>
            <Route path="/configuracion/privacidad/personas" element={<ElegirPersonas />} />
            <Route path="/configuracion/privacidad" element={<p>pantalla privacidad</p>} />
          </Routes>
        </ConfirmarProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

beforeEach(() => {
  Object.values(UserService).forEach((fn) => fn.mockReset())
  UserService.privacidad.mockResolvedValue({ privada: true, audienciaActividad: 'SELECCION', cantidadSeleccion: 1 })
  UserService.candidatos.mockResolvedValue(
    pagina([cand('1', { seleccionado: true }), cand('2', { amigo: true }), cand('3')])
  )
})

describe('ElegirPersonas', () => {
  it('lista a mis seguidores con casillas (aria-checked), insignia "Amigo" y el contador de elegidas', async () => {
    renderPagina()
    expect(await screen.findByRole('heading', { level: 1, name: 'Elegir personas' })).toBeInTheDocument()
    const c1 = await screen.findByRole('checkbox', { name: /Persona1/ })
    expect(c1).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('checkbox', { name: /Persona2/ })).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByText('Amigo')).toBeInTheDocument()
    expect(screen.getByText('1 elegida')).toBeInTheDocument()
  })

  it('marcar y desmarcar actualiza el contador y habilita Guardar', async () => {
    renderPagina()
    const guardar = await screen.findByRole('button', { name: 'Guardar' })
    expect(guardar).toBeDisabled()

    await userEvent.click(screen.getByRole('checkbox', { name: /Persona2/ }))
    expect(screen.getByText('2 elegidas')).toBeInTheDocument()
    expect(guardar).toBeEnabled()

    await userEvent.click(screen.getByRole('checkbox', { name: /Persona2/ }))
    expect(screen.getByText('1 elegida')).toBeInTheDocument()
    expect(guardar).toBeDisabled()
  })

  it('Guardar envía solo el diff (agregar y quitar)', async () => {
    UserService.guardarSeleccion.mockResolvedValue({ cantidadSeleccion: 2 })
    renderPagina()

    await userEvent.click(await screen.findByRole('checkbox', { name: /Persona3/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /Persona1/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() =>
      expect(UserService.guardarSeleccion).toHaveBeenCalledWith({ agregar: ['3'], quitar: ['1'] })
    )
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
  })

  it('un error al guardar conserva los cambios y muestra el mensaje', async () => {
    UserService.guardarSeleccion.mockRejectedValue(Object.assign(new Error('Podés elegir hasta 500 personas'), { status: 400 }))
    renderPagina()

    await userEvent.click(await screen.findByRole('checkbox', { name: /Persona3/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Podés elegir hasta 500 personas')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Persona3/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled()
  })

  it('"Solo amigos" filtra la lista cargada', async () => {
    renderPagina()
    await screen.findByRole('checkbox', { name: /Persona1/ })

    await userEvent.click(screen.getByRole('button', { name: 'Solo amigos' }))

    expect(screen.getByRole('checkbox', { name: /Persona2/ })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /Persona1/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Solo amigos' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('el buscador filtra en el servidor por prefijo con espera', async () => {
    renderPagina()
    await screen.findByRole('checkbox', { name: /Persona1/ })
    UserService.candidatos.mockResolvedValue(pagina([cand('9')]))

    await userEvent.type(screen.getByRole('searchbox'), 'pa')

    await waitFor(() => expect(UserService.candidatos).toHaveBeenLastCalledWith({ q: 'pa', page: 0 }), { timeout: 2000 })
    expect(await screen.findByRole('checkbox', { name: /Persona9/ })).toBeInTheDocument()
  })

  it('sin seguidores muestra el vacío explicativo', async () => {
    UserService.candidatos.mockResolvedValue(pagina([]))
    UserService.privacidad.mockResolvedValue({ privada: true, audienciaActividad: 'SELECCION', cantidadSeleccion: 0 })
    renderPagina()
    expect(await screen.findByText('Todavía no tenés seguidores.')).toBeInTheDocument()
  })

  it('"Ver más" pide la página siguiente y conserva las marcas', async () => {
    UserService.candidatos
      .mockResolvedValueOnce(pagina([cand('1')], 0, 2))
      .mockResolvedValueOnce(pagina([cand('4')], 1, 2))
    renderPagina()

    await userEvent.click(await screen.findByRole('checkbox', { name: /Persona1/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Ver más' }))

    expect(await screen.findByRole('checkbox', { name: /Persona4/ })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: /Persona1/ })).toHaveAttribute('aria-checked', 'true')
    expect(UserService.candidatos).toHaveBeenLastCalledWith({ q: undefined, page: 1 })
  })

  it('volver con cambios sin guardar pide confirmación; sin cambios vuelve directo', async () => {
    renderPagina()
    await screen.findByRole('checkbox', { name: /Persona1/ })
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByText('pantalla privacidad')).toBeInTheDocument()
  })

  it('con cambios, "Volver" confirma antes de salir y cancelar se queda', async () => {
    renderPagina()
    await userEvent.click(await screen.findByRole('checkbox', { name: /Persona3/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))

    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent('cambios sin guardar')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Seguir editando' }))
    expect(screen.queryByText('pantalla privacidad')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Salir sin guardar' }))
    expect(await screen.findByText('pantalla privacidad')).toBeInTheDocument()
  })
})
