import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../hooks/useEscritorio', () => ({ useEscritorio: vi.fn(() => false) }))
vi.mock('../../utils/imagenFototeca', () => ({
  abrirImagen: vi.fn(),
  exportarFoto: vi.fn(),
  exportarOriginalReducido: vi.fn(),
}))

import { abrirImagen, exportarFoto, exportarOriginalReducido } from '../../utils/imagenFototeca'
import { estadoInicial } from '../../utils/edicionFoto'
import { estadoParaBorrador } from '../../utils/borradorFoto'
import EditorFoto from './EditorFoto'

const bitmap = { width: 4000, height: 3000, close: vi.fn() }
const original = new File(['o'], 'original.webp', { type: 'image/webp' })
const miniatura = new File(['m'], 'miniatura.webp', { type: 'image/webp' })
const final = new File(['f'], 'final.webp', { type: 'image/webp' })

function dibujar(props = {}) {
  const onConfirmar = vi.fn().mockResolvedValue(undefined)
  const onGuardarBorrador = vi.fn().mockResolvedValue(undefined)
  render(
    <EditorFoto
      fuente={new File(['a'], 'paisaje.jpg', { type: 'image/jpeg' })}
      nombre="paisaje.jpg"
      accion="Subir"
      onConfirmar={onConfirmar}
      onGuardarBorrador={onGuardarBorrador}
      onCerrar={vi.fn()}
      {...props}
    />
  )
  return { onConfirmar, onGuardarBorrador }
}
const listo = () => screen.findByRole('group', { name: /marco de recorte/i })

beforeEach(() => {
  vi.clearAllMocks()
  abrirImagen.mockResolvedValue(bitmap)
  exportarOriginalReducido.mockResolvedValue(original)
  exportarFoto.mockImplementation(async (_b, _e, nombre) => (nombre === 'miniatura' ? miniatura : final))
})

describe('EditorFoto (guardar borrador)', () => {
  it('sin onGuardarBorrador no se ofrece', async () => {
    dibujar({ onGuardarBorrador: undefined })
    await listo()
    expect(screen.queryByRole('button', { name: 'Guardar borrador' })).toBeNull()
  })

  it('es una accion secundaria junto al unico boton primario', async () => {
    dibujar()
    await listo()
    const guardar = screen.getByRole('button', { name: 'Guardar borrador' })
    expect(guardar.className).toContain('ui-boton--secundario')
    expect(document.querySelectorAll('.ui-boton--primario')).toHaveLength(1)
    expect(guardar.parentElement).toBe(screen.getByRole('button', { name: 'Subir' }).parentElement)
  })

  it('guarda el original reducido, la miniatura y todo el estado con la descripcion', async () => {
    const { onGuardarBorrador, onConfirmar } = dibujar()
    await listo()
    fireEvent.change(screen.getByRole('slider', { name: 'Exposición' }), { target: { value: '15' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '2' } })
    await userEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Texto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    fireEvent.change(screen.getByLabelText('Descripción (opcional)'), { target: { value: '  Mi borrador ' } })
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))

    await waitFor(() => expect(onGuardarBorrador).toHaveBeenCalledTimes(1))
    const { imagen, miniatura: mini, estado } = onGuardarBorrador.mock.calls[0][0]
    expect(imagen).toBe(original)
    expect(mini).toBe(miniatura)
    expect(exportarOriginalReducido).toHaveBeenCalledWith(bitmap, 'paisaje.jpg')
    const llamadaMini = exportarFoto.mock.calls.find((c) => c[2] === 'miniatura')
    expect(llamadaMini[3]).toEqual({ ancho: 240, alto: 300 })
    expect(estado).toMatchObject({ v: 1, brillo: 15, zoom: 2, leyenda: 'Mi borrador' })
    expect(estado.capas).toHaveLength(1)
    // guardar un borrador no sube la foto
    expect(onConfirmar).not.toHaveBeenCalled()
  })

  it('mientras guarda deshabilita las acciones y muestra el estado', async () => {
    let terminar
    const { onGuardarBorrador } = dibujar({ onGuardarBorrador: vi.fn(() => new Promise((r) => { terminar = r })) })
    await listo()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled())
    expect(screen.getByRole('button', { name: 'Procesando…' })).toBeDisabled()
    terminar()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar borrador' })).toBeEnabled())
    expect(onGuardarBorrador).toBeDefined()
  })

  it('si falla la exportacion o el guardado muestra el motivo y sigue abierto', async () => {
    exportarOriginalReducido.mockRejectedValueOnce(new Error('canvas'))
    const { onGuardarBorrador } = dibujar()
    await listo()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos preparar la foto. Probá de nuevo.')
    expect(onGuardarBorrador).not.toHaveBeenCalled()
    onGuardarBorrador.mockRejectedValueOnce(Object.assign(new Error('x'), { status: 409, message: 'Llegaste al máximo de 20 borradores' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    expect(await screen.findByText('Llegaste al máximo de 20 borradores')).toBeInTheDocument()
  })
})

describe('EditorFoto (retomar un borrador)', () => {
  const guardado = estadoParaBorrador(
    {
      ...estadoInicial(),
      zoom: 2,
      giro: 90,
      brillo: 12,
      temperatura: -30,
      filtro: 'cine',
      marco: 'polaroid',
      capas: [{ id: 'capa-7', tipo: 'texto', texto: 'Viernes', x: 0.4, y: 0.6, tam: 0.1, rotacion: 5, fuente: 'serif', peso: 900, color: '#ffd23f', alineacion: 'izq', espaciado: 3, opacidad: 0.9, fondo: { activo: true, color: '#000000', opacidad: 0.5 }, sombra: false }],
    },
    'Con descripcion'
  )

  function abrirBorrador(props = {}) {
    const blob = new Blob(['i'], { type: 'image/webp' })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: () => Promise.resolve(blob) }))
    return dibujar({ fuente: '/api/usuarios/me/fototeca/borradores/b1/imagen?v=1', borrador: { id: 'b1', estado: guardado }, ...props })
  }

  it('restaura el editor exacto: ajustes, filtro, marco, capas y descripcion', async () => {
    abrirBorrador()
    await listo()
    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveValue('2')
    expect(screen.getByRole('slider', { name: 'Exposición' })).toHaveValue('12')
    expect(screen.getByRole('slider', { name: 'Temperatura' })).toHaveValue('-30')
    expect(screen.getByRole('button', { name: 'Cine' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Polaroid' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Capa 1: Viernes' })).toBeInTheDocument()
    expect(screen.getByLabelText('Descripción (opcional)')).toHaveValue('Con descripcion')
    vi.unstubAllGlobals()
  })

  it('"Subir" exporta con el estado restaurado', async () => {
    const { onConfirmar } = abrirBorrador()
    await listo()
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    await waitFor(() => expect(onConfirmar).toHaveBeenCalled())
    const estado = exportarFoto.mock.calls.find((c) => c[2] !== 'miniatura')[1]
    expect(estado).toMatchObject({ zoom: 2, giro: 90, brillo: 12, temperatura: -30, filtro: 'cine', marco: 'polaroid' })
    expect(estado.capas[0]).toMatchObject({ id: 'capa-7', texto: 'Viernes' })
    vi.unstubAllGlobals()
  })

  it('guardar de nuevo solo manda estado y miniatura (la imagen ya esta en el servidor)', async () => {
    const { onGuardarBorrador } = abrirBorrador()
    await listo()
    fireEvent.change(screen.getByRole('slider', { name: 'Exposición' }), { target: { value: '20' } })
    await userEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))
    await waitFor(() => expect(onGuardarBorrador).toHaveBeenCalled())
    const payload = onGuardarBorrador.mock.calls[0][0]
    expect(payload.imagen).toBeUndefined()
    expect(payload.miniatura).toBe(miniatura)
    expect(payload.estado.brillo).toBe(20)
    expect(exportarOriginalReducido).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('las capas nuevas no chocan con los ids de las guardadas', async () => {
    abrirBorrador()
    await listo()
    await userEvent.click(within(screen.getByRole('toolbar')).getByRole('button', { name: 'Texto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Agregar texto' }))
    const estado = await (async () => {
      await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
      await waitFor(() => expect(exportarFoto).toHaveBeenCalled())
      return exportarFoto.mock.calls.find((c) => c[2] !== 'miniatura')[1]
    })()
    const ids = estado.capas.map((c) => c.id)
    expect(new Set(ids).size).toBe(2)
    vi.unstubAllGlobals()
  })

  it('un estado manipulado o corrupto igual abre el editor con valores validos', async () => {
    abrirBorrador({ borrador: { id: 'b1', estado: { v: 99, zoom: 'x', giro: 45, capas: [null, { id: 1 }], leyenda: 5 } } })
    await listo()
    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveValue('1')
    expect(screen.getByLabelText('Descripción (opcional)')).toHaveValue('')
    expect(screen.queryByRole('button', { name: /^Capa 1/ })).toBeNull()
    vi.unstubAllGlobals()
  })
})
