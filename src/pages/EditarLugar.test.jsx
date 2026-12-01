import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

vi.mock('../services/lugaresService', () => ({
  obtenerLugar: vi.fn(),
  actualizarLugar: vi.fn(),
  subirLogoLugar: vi.fn(),
  quitarLogoLugar: vi.fn(),
  subirFotoLugar: vi.fn(),
  ordenarFotosLugar: vi.fn(),
  quitarFotoLugar: vi.fn(),
  subirVideoLugar: vi.fn(),
  borrarVideoLugar: vi.fn(),
  urlVideoLugar: vi.fn(() => null),
}))
vi.mock('../components/perfil/EditorFoto', () => ({
  default: ({ formato, titulo, onConfirmar }) => (
    <div role="dialog" aria-label={titulo} data-formato={formato.id}>
      <button type="button" onClick={() => onConfirmar({ archivo: new File(['x'], 'editado.webp', { type: 'image/webp' }) })}>
        Confirmar edición
      </button>
    </div>
  ),
}))

import { actualizarLugar, ordenarFotosLugar, subirFotoLugar, subirLogoLugar } from '../services/lugaresService'
import { obtenerLugar } from '../services/lugaresService'
import { cuerpoLugar } from '../utils/lugarFormulario'
import EditarLugar from './EditarLugar'

const lugar = {
  id: 'l1', nombre: 'Brader', tipo: 'BAR', localidad: 'CAPITAL', direccion: 'Calle 123', verificado: true, ubicacionVerificada: true,
  latitud: -32.88, longitud: -68.84, generos: ['cocteleria'], fotos: ['a.webp', 'b.webp'], logo: null, descripcion: 'Un bar', horarios: [{ dia: 'Viernes', apertura: '22:00', cierre: '04:00' }],
}

function dibujar() {
  return render(
    <MemoryRouter initialEntries={['/gerente/lugares/l1']}>
      <Routes>
        <Route path="/gerente/lugares/:id" element={<EditarLugar />} />
      </Routes>
    </MemoryRouter>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  obtenerLugar.mockResolvedValue(lugar)
})

describe('EditarLugar', () => {
  it('muestra las secciones del lugar y el estado de la ubicación', async () => {
    dibujar()
    expect(await screen.findByRole('heading', { name: 'Brader', level: 1 })).toBeInTheDocument()
    for (const nombre of ['Identidad', 'Géneros por defecto', 'Fotos', 'Video', 'Ubicación', 'Horarios', 'Contacto']) {
      expect(screen.getByRole('heading', { name: nombre })).toBeInTheDocument()
    }
    expect(screen.getByText('Verificada')).toBeInTheDocument()
    expect(screen.getByText('Si cambiás la dirección, la vamos a verificar de nuevo.')).toBeInTheDocument()
  })

  it('una ubicación sin verificar se ve como pendiente', async () => {
    obtenerLugar.mockResolvedValue({ ...lugar, ubicacionVerificada: false })
    dibujar()
    expect(await screen.findByText('Pendiente de verificación', { selector: 'span' })).toBeInTheDocument()
  })

  it('elegir un logo abre el editor con formato de logo circular y al confirmar lo sube', async () => {
    subirLogoLugar.mockResolvedValue({ ...lugar, logo: 'logo.webp' })
    const user = userEvent.setup()
    dibujar()
    await screen.findByRole('heading', { name: 'Brader', level: 1 })
    await user.upload(screen.getByLabelText('Elegir logo', { selector: 'input' }), new File(['x'], 'logo.png', { type: 'image/png' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar logo' })
    expect(dialogo).toHaveAttribute('data-formato', 'lugar-logo')
    await user.click(within(dialogo).getByRole('button', { name: 'Confirmar edición' }))
    await waitFor(() => expect(subirLogoLugar).toHaveBeenCalledWith('l1', expect.any(File)))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByRole('img', { name: 'Logo de Brader' })).toBeInTheDocument()
  })

  it('una foto del lugar se edita en 16:10 y se sube al final', async () => {
    subirFotoLugar.mockResolvedValue({ ...lugar, fotos: ['a.webp', 'b.webp', 'c.webp'] })
    const user = userEvent.setup()
    dibujar()
    await screen.findByRole('heading', { name: 'Brader', level: 1 })
    await user.upload(screen.getByLabelText('Agregar foto', { selector: 'input' }), new File(['x'], 'foto.png', { type: 'image/png' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Editar foto del lugar' })
    expect(dialogo).toHaveAttribute('data-formato', 'lugar-portada')
    await user.click(within(dialogo).getByRole('button', { name: 'Confirmar edición' }))
    await waitFor(() => expect(subirFotoLugar).toHaveBeenCalledWith('l1', expect.any(File)))
    expect(await screen.findByRole('button', { name: 'Quitar la foto 3' })).toBeInTheDocument()
  })

  it('"Bajar" una foto manda el orden completo y con 8 fotos no deja agregar', async () => {
    ordenarFotosLugar.mockResolvedValue({ ...lugar, fotos: ['b.webp', 'a.webp'] })
    const user = userEvent.setup()
    dibujar()
    await screen.findByRole('heading', { name: 'Brader', level: 1 })
    await user.click(screen.getByRole('button', { name: 'Bajar la foto 1' }))
    expect(ordenarFotosLugar).toHaveBeenCalledWith('l1', ['b.webp', 'a.webp'])
  })

  it('con ocho fotos el control de agregar queda deshabilitado', async () => {
    obtenerLugar.mockResolvedValue({ ...lugar, fotos: Array.from({ length: 8 }, (_, i) => `f${i}.webp`) })
    dibujar()
    expect(await screen.findByRole('button', { name: 'Agregar foto' })).toBeDisabled()
    expect(screen.getByText('Llegaste al máximo de 8 fotos')).toBeInTheDocument()
  })

  it('guardar envía el cuerpo sin fotos ni logo y con los géneros elegidos', async () => {
    actualizarLugar.mockResolvedValue({ ...lugar, nombre: 'Brader 2' })
    const user = userEvent.setup()
    dibujar()
    const nombre = await screen.findByLabelText('Nombre')
    await user.clear(nombre)
    await user.type(nombre, 'Brader 2')
    await user.click(screen.getByRole('button', { name: 'House' }))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(actualizarLugar).toHaveBeenCalledTimes(1))
    const [id, cuerpo] = actualizarLugar.mock.calls[0]
    expect(id).toBe('l1')
    expect(cuerpo).toMatchObject({ nombre: 'Brader 2', tipo: 'BAR', localidad: 'CAPITAL', generos: ['cocteleria', 'house'], latitud: -32.88, longitud: -68.84 })
    expect(cuerpo).not.toHaveProperty('fotos')
    expect(cuerpo).not.toHaveProperty('logo')
    expect(cuerpo.horarios).toEqual([{ dia: 'Viernes', apertura: '22:00', cierre: '04:00' }])
  })

  it('un lugar ajeno o inexistente muestra el error y el enlace al panel', async () => {
    obtenerLugar.mockRejectedValue(Object.assign(new Error('x'), { status: 403 }))
    dibujar()
    expect(await screen.findByText('Este lugar no existe o no es tuyo.')).toBeInTheDocument()
    for (const enlace of screen.getAllByRole('link', { name: 'Volver al panel' })) expect(enlace).toHaveAttribute('href', '/vista-admin-boliche')
  })
})

describe('cuerpoLugar', () => {
  const f = { nombre: ' Bar ', direccion: ' Calle 1 ', localidad: 'MAIPU', tipo: 'BAR', descripcion: ' d ', generos: ['house'], capacidad: '', telefono: '', email: '', sitioWeb: '', horarios: [{ dia: 'Lunes', apertura: '', cierre: '' }, { dia: 'Martes', apertura: '20:00', cierre: '' }] }

  it('recorta textos, descarta días sin horario y reenvía las coordenadas', () => {
    expect(cuerpoLugar({ latitud: -1, longitud: -2 }, f)).toMatchObject({
      nombre: 'Bar', direccion: 'Calle 1', descripcion: 'd', capacidad: null, latitud: -1, longitud: -2,
      horarios: [{ dia: 'Martes', apertura: '20:00', cierre: '' }],
    })
    expect(cuerpoLugar({}, f)).toMatchObject({ latitud: null, longitud: null })
  })

  it('la capacidad se manda como número', () => {
    expect(cuerpoLugar({}, { ...f, capacidad: '300' }).capacidad).toBe(300)
  })
})
