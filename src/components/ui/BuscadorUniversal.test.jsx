import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { useState } from 'react'
import { render, screen, act, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}` }))
vi.mock('../../services/busquedaService', () => ({ buscarTodo: vi.fn() }))
vi.mock('../../context/LocalidadContext', () => ({ LOCALIDADES: [{ id: 'CAPITAL', nombre: 'Capital' }] }))

import { buscarTodo } from '../../services/busquedaService'
import BuscadorUniversal from './BuscadorUniversal'

const RESULTADOS = {
  personas: [
    { id: 'u1', username: 'ana', nombre: 'Ana Pérez', fotoPerfil: '', privada: true, estadoActividad: { enLinea: true } },
    { id: 'u2', username: 'anita', nombre: 'Anita', privada: false },
  ],
  lugares: [{ id: 'l1', nombre: 'Anabella Bar', tipo: 'BAR', localidad: 'CAPITAL', foto: null }],
  eventos: [{ id: 'e1', titulo: 'Anoche Fest', fecha: '2026-12-05T22:00:00', lugarNombre: 'Nikki', imagen: '' }],
}

function Ubicacion() {
  const { pathname, search } = useLocation()
  return <output data-testid="ubicacion">{pathname + search}</output>
}

function Envoltorio({ onEnviar = vi.fn(), onSeleccion }) {
  const [valor, setValor] = useState('')
  return (
    <MemoryRouter>
      <BuscadorUniversal valor={valor} onCambio={setValor} onEnviar={onEnviar} onSeleccion={onSeleccion} etiqueta="Buscar" />
      <Ubicacion />
      <button type="button">afuera</button>
    </MemoryRouter>
  )
}

const campo = () => screen.getByRole('combobox')
let usuario

beforeEach(() => {
  vi.useFakeTimers()
  // RTL solo avanza timers falsos si detecta `jest`: se lo simula para vitest.
  vi.stubGlobal('jest', { advanceTimersByTime: (ms) => vi.advanceTimersByTime(ms) })
  usuario = userEvent.setup({ delay: null })
  buscarTodo.mockReset()
  buscarTodo.mockResolvedValue(RESULTADOS)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function escribir(texto) {
  await usuario.type(campo(), texto)
  await act(async () => { await vi.advanceTimersByTimeAsync(300) })
}

describe('BuscadorUniversal: combobox', () => {
  it('es un combobox ARIA cerrado hasta tener 2 caracteres', async () => {
    render(<Envoltorio />)
    expect(campo()).toHaveAttribute('aria-expanded', 'false')
    await escribir('a')
    expect(buscarTodo).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('con 2 caracteres consulta tras el debounce y agrupa Personas, Lugares y Eventos con su marca de tipo', async () => {
    render(<Envoltorio />)
    await escribir('an')
    expect(buscarTodo).toHaveBeenCalledTimes(1)
    expect(campo()).toHaveAttribute('aria-expanded', 'true')
    const lista = screen.getByRole('listbox')
    expect(campo()).toHaveAttribute('aria-controls', lista.id)
    const grupos = within(lista).getAllByRole('group').map((g) => g.getAttribute('aria-labelledby'))
    expect(grupos).toHaveLength(3)
    expect(screen.getByRole('group', { name: 'Personas' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Lugares' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Eventos' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Persona: Ana Pérez, @ana, cuenta privada' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Lugar: Anabella Bar' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Evento: Anoche Fest' })).toBeInTheDocument()
    // etiquetas visibles de tipo
    expect(within(screen.getByRole('group', { name: 'Personas' })).getAllByText('Persona')).toHaveLength(2)
    expect(within(screen.getByRole('group', { name: 'Lugares' })).getByText('Lugar')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Eventos' })).getByText('Evento')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Ver todos los resultados de “an”/ })).toBeInTheDocument()
  })

  it('las flechas recorren las opciones de todos los grupos (y "Ver todos") con aria-activedescendant', async () => {
    render(<Envoltorio />)
    await escribir('an')
    const opciones = screen.getAllByRole('option')
    expect(opciones).toHaveLength(5)
    expect(campo()).not.toHaveAttribute('aria-activedescendant')
    await usuario.keyboard('{ArrowDown}')
    expect(campo()).toHaveAttribute('aria-activedescendant', opciones[0].id)
    expect(opciones[0]).toHaveAttribute('aria-selected', 'true')
    await usuario.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(campo()).toHaveAttribute('aria-activedescendant', opciones[3].id)
    await usuario.keyboard('{ArrowDown}{ArrowDown}')
    expect(campo()).toHaveAttribute('aria-activedescendant', opciones[4].id)
    await usuario.keyboard('{ArrowUp}')
    expect(campo()).toHaveAttribute('aria-activedescendant', opciones[3].id)
  })

  it.each([
    [1, 1, '/perfil/anita'],
    [2, 2, '/lugar/l1'],
    [3, 3, '/evento/e1'],
  ])('Enter sobre la opción %i abre %s', async (_n, bajadas, destino) => {
    const alElegir = vi.fn()
    render(<Envoltorio onSeleccion={alElegir} />)
    await escribir('an')
    await usuario.keyboard('{ArrowDown}'.repeat(bajadas + 1) + '{Enter}')
    expect(screen.getByTestId('ubicacion')).toHaveTextContent(destino)
    expect(alElegir).toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('el clic en una persona navega a su perfil', async () => {
    render(<Envoltorio />)
    await escribir('an')
    await usuario.click(screen.getByRole('option', { name: /Persona: Ana Pérez/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/perfil/ana')
  })

  it('la última fila va a /buscar?q=…&tipo=todo', async () => {
    render(<Envoltorio />)
    await escribir('an')
    await usuario.click(screen.getByRole('option', { name: /Ver todos los resultados/ }))
    expect(screen.getByTestId('ubicacion')).toHaveTextContent('/buscar?q=an&tipo=todo')
  })

  it('Enter sin opción activa envía el texto (onEnviar)', async () => {
    const onEnviar = vi.fn()
    render(<Envoltorio onEnviar={onEnviar} />)
    await escribir('an')
    await usuario.keyboard('{Enter}')
    expect(onEnviar).toHaveBeenCalledWith('an')
  })

  it('Escape cierra el menú y conserva el texto; escribir lo reabre', async () => {
    render(<Envoltorio />)
    await escribir('an')
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(campo()).toHaveValue('an')
    expect(campo()).toHaveAttribute('aria-expanded', 'false')
    await usuario.type(campo(), 'a')
    await act(async () => { await vi.advanceTimersByTimeAsync(300) })
    expect(screen.getByRole('listbox')).toBeInTheDocument()
  })

  it('el clic fuera cierra el menú', async () => {
    render(<Envoltorio />)
    await escribir('an')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: 'afuera' }))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('sin resultados muestra el mensaje plano', async () => {
    buscarTodo.mockResolvedValue({ eventos: [], lugares: [], personas: [] })
    render(<Envoltorio />)
    await escribir('zz')
    expect(screen.getAllByText('No encontramos nada con “zz”.').length).toBeGreaterThan(0)
    expect(screen.queryByRole('option')).toBeNull()
  })

  it('un grupo vacío no se muestra (anónimo: sin Personas)', async () => {
    buscarTodo.mockResolvedValue({ ...RESULTADOS, personas: [] })
    render(<Envoltorio />)
    await escribir('an')
    expect(screen.queryByRole('group', { name: 'Personas' })).toBeNull()
    expect(screen.getByRole('group', { name: 'Lugares' })).toBeInTheDocument()
  })

  it('debounce: escribir rápido hace una sola petición y aborta la anterior', async () => {
    const señales = []
    buscarTodo.mockImplementation((q, _l, { signal }) => {
      señales.push(signal)
      return new Promise(() => {})
    })
    render(<Envoltorio />)
    await usuario.type(campo(), 'an')
    await act(async () => { await vi.advanceTimersByTimeAsync(250) })
    expect(buscarTodo).toHaveBeenCalledTimes(1)
    await usuario.type(campo(), 'a')
    expect(señales[0].aborted).toBe(true)
    await act(async () => { await vi.advanceTimersByTimeAsync(250) })
    expect(buscarTodo).toHaveBeenCalledTimes(2)
    expect(buscarTodo.mock.calls[1][0]).toBe('ana')
  })
})
