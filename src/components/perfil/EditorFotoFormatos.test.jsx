import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../utils/imagenFototeca', () => ({
  abrirImagen: vi.fn(),
  exportarFoto: vi.fn(),
}))

import { abrirImagen, exportarFoto } from '../../utils/imagenFototeca'
import { EVENTO_PORTADA, LUGAR_LOGO, LUGAR_PORTADA } from '../../utils/formatosFoto'
import EditorFoto from './EditorFoto'

const bitmap = { width: 4000, height: 3000, close: vi.fn() }
const archivoExportado = new File(['x'], 'salida.webp', { type: 'image/webp' })

function dibujar(props = {}) {
  const onConfirmar = vi.fn().mockResolvedValue(undefined)
  render(
    <EditorFoto
      fuente={new File(['a'], 'foto.jpg', { type: 'image/jpeg' })}
      nombre="foto.jpg"
      accion="Usar foto"
      onConfirmar={onConfirmar}
      onCerrar={vi.fn()}
      {...props}
    />
  )
  return { onConfirmar }
}

const marco = () => screen.findByRole('group', { name: /marco de recorte/i })
const nombresBarra = () => within(screen.getByRole('toolbar')).getAllByRole('button').map((b) => b.getAttribute('aria-label'))

beforeEach(() => {
  vi.clearAllMocks()
  abrirImagen.mockResolvedValue(bitmap)
  exportarFoto.mockResolvedValue(archivoExportado)
})

describe('EditorFoto con formato', () => {
  it('sin formato es el editor de la Fototeca: capas, leyenda y salida 1080x1350', async () => {
    dibujar()
    await marco()
    expect(nombresBarra()).toEqual(expect.arrayContaining(['Texto', 'Stickers', 'Marco']))
    expect(screen.getByText('1080 × 1350 px')).toBeInTheDocument()
    expect(screen.getByLabelText(/descripción/i)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).not.toHaveClass('editor-foto--circular')
    await userEvent.click(screen.getByRole('button', { name: 'Usar foto' }))
    expect(exportarFoto).toHaveBeenCalledWith(bitmap, expect.any(Object), 'foto.jpg')
  })

  it('el logo es cuadrado, redondo y sin leyenda ni capas', async () => {
    const { onConfirmar } = dibujar({ formato: LUGAR_LOGO })
    const elMarco = await marco()
    expect(screen.getByRole('dialog')).toHaveClass('editor-foto--circular')
    expect(screen.getByText('512 × 512 px')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recorte cuadrado' })).toBeInTheDocument()
    // 4000x3000: el cuadrado de 3000 ocupa el 75% del ancho y todo el alto
    expect(elMarco.style.width).toBe('75%')
    expect(elMarco.style.height).toBe('100%')
    expect(nombresBarra()).not.toEqual(expect.arrayContaining(['Texto']))
    for (const herramienta of ['Texto', 'Stickers', 'Marco']) {
      expect(nombresBarra()).not.toContain(herramienta)
    }
    expect(screen.queryByLabelText(/descripción/i)).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Usar foto' }))
    expect(exportarFoto).toHaveBeenCalledWith(bitmap, expect.any(Object), 'foto.jpg', { ancho: 512, alto: 512 })
    expect(onConfirmar).toHaveBeenCalledWith({ archivo: archivoExportado, leyenda: '' })
  })

  it('la portada de un evento es 4:5 sin leyenda ni capas y permite saltar la edición', async () => {
    dibujar({ formato: EVENTO_PORTADA, permitirSaltar: true })
    const elMarco = await marco()
    expect(screen.getByText('1080 × 1350 px')).toBeInTheDocument()
    expect(elMarco.style.height).toBe('100%')
    expect(nombresBarra()).not.toContain('Stickers')
    expect(screen.queryByLabelText(/descripción/i)).toBeNull()
    expect(screen.getByRole('dialog')).not.toHaveClass('editor-foto--circular')
    await userEvent.click(screen.getByRole('button', { name: /saltar edición/i }))
    expect(exportarFoto).toHaveBeenCalledWith(bitmap, expect.objectContaining({ zoom: 1 }), 'foto.jpg', { ancho: 1080, alto: 1350 })
  })

  it('la foto de un lugar es 16:10: el marco ocupa todo el ancho de una foto horizontal', async () => {
    dibujar({ formato: LUGAR_PORTADA })
    const elMarco = await marco()
    expect(screen.getByText('1600 × 1000 px')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Recorte 16:10' })).toBeInTheDocument()
    expect(elMarco.style.width).toBe('100%')
    expect(parseFloat(elMarco.style.height)).toBeCloseTo((2500 / 3000) * 100, 4)
  })

  it('no ofrece guardar borrador fuera de la Fototeca aunque se pase el manejador', async () => {
    dibujar({ formato: LUGAR_LOGO, onGuardarBorrador: vi.fn() })
    await marco()
    expect(screen.queryByRole('button', { name: /borrador/i })).toBeNull()
  })

  it('un texto propio pisa el del formato', async () => {
    dibujar({ formato: LUGAR_LOGO, textos: { recorteNombre: 'Recorte del logo' } })
    await marco()
    expect(screen.getByRole('heading', { name: 'Recorte del logo' })).toBeInTheDocument()
  })
})
