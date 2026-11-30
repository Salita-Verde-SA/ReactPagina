import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../hooks/useEscritorio', () => ({ useEscritorio: vi.fn(() => false) }))
vi.mock('../../utils/imagenFototeca', () => ({ abrirImagen: vi.fn(), exportarFoto: vi.fn() }))

import { abrirImagen, exportarFoto } from '../../utils/imagenFototeca'
import { useEscritorio } from '../../hooks/useEscritorio'
import EditorFoto from './EditorFoto'

/** Boton de la barra de herramientas (los grupos plegables tienen cabeceras con nombres iguales). */
const barraBtn = (nombre) => within(screen.getByRole('toolbar')).getByRole('button', { name: nombre })

const bitmap = { width: 4000, height: 3000, close: vi.fn() }

async function abrir() {
  render(<EditorFoto fuente={new File(['a'], 'a.jpg', { type: 'image/jpeg' })} nombre="a.jpg" accion="Subir" onConfirmar={vi.fn()} onCerrar={vi.fn()} />)
  await screen.findByRole('group', { name: /marco de recorte/i })
}

/** Boton de cabecera de una tarjeta (el h3 contiene el boton). */
const cabecera = (nombre) => screen.getByRole('heading', { name: nombre }).querySelector('button')
const tarjeta = (nombre) => screen.getByRole('heading', { name: nombre }).closest('section')
const cuerpo = (nombre) => document.getElementById(cabecera(nombre).getAttribute('aria-controls'))

beforeEach(() => {
  vi.clearAllMocks()
  useEscritorio.mockReturnValue(false)
  abrirImagen.mockResolvedValue(bitmap)
  exportarFoto.mockResolvedValue(new File(['x'], 's.webp', { type: 'image/webp' }))
})

describe('EditorFoto (tarjetas plegables)', () => {
  it('la cabecera es un boton dentro del titulo, con aria-expanded y aria-controls al cuerpo', async () => {
    await abrir()
    for (const nombre of ['Recorte 4:5', 'Luz', 'Color', 'Detalle', 'Curvas', 'Filtros']) {
      const boton = cabecera(nombre)
      expect(boton, nombre).not.toBeNull()
      expect(boton, nombre).toHaveAttribute('aria-expanded')
      expect(cuerpo(nombre), nombre).not.toBeNull()
      expect(tarjeta(nombre)).toContainElement(cuerpo(nombre))
    }
  })

  it('por defecto solo esta abierto el grupo de la herramienta activa (Recorte); el resto, plegado', async () => {
    await abrir()
    expect(cabecera('Recorte 4:5')).toHaveAttribute('aria-expanded', 'true')
    for (const nombre of ['Luz', 'Color', 'Detalle', 'Curvas', 'Filtros']) {
      expect(cabecera(nombre), nombre).toHaveAttribute('aria-expanded', 'false')
      expect(tarjeta(nombre), nombre).toHaveAttribute('data-abierta', 'false')
    }
    expect(tarjeta('Recorte 4:5')).toHaveAttribute('data-abierta', 'true')
  })

  it('clic y Enter/Espacio abren y cierran; se pueden abrir varias a la vez', async () => {
    await abrir()
    await userEvent.click(cabecera('Luz'))
    expect(cabecera('Luz')).toHaveAttribute('aria-expanded', 'true')
    cabecera('Color').focus()
    await userEvent.keyboard('{Enter}')
    expect(cabecera('Color')).toHaveAttribute('aria-expanded', 'true')
    cabecera('Detalle').focus()
    await userEvent.keyboard(' ')
    expect(cabecera('Detalle')).toHaveAttribute('aria-expanded', 'true')
    // todas siguen abiertas a la vez
    expect(cabecera('Luz')).toHaveAttribute('aria-expanded', 'true')
    expect(cabecera('Recorte 4:5')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(cabecera('Luz'))
    expect(cabecera('Luz')).toHaveAttribute('aria-expanded', 'false')
  })

  it('elegir una herramienta abre su grupo y deja como estaban los demas', async () => {
    await abrir()
    await userEvent.click(barraBtn('Filtros'))
    expect(cabecera('Filtros')).toHaveAttribute('aria-expanded', 'true')
    expect(cabecera('Recorte 4:5')).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Ajustes' }))
    for (const nombre of ['Luz', 'Color', 'Detalle']) expect(cabecera(nombre), nombre).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(barraBtn('Curvas'))
    expect(cabecera('Curvas')).toHaveAttribute('aria-expanded', 'true')
  })

  it('un grupo con valores distintos del neutro muestra el indicador "Editado" (accesible, fuera del nombre)', async () => {
    await abrir()
    expect(tarjeta('Luz').querySelector('.editor-foto__editado')).toBeNull()
    fireEvent.change(screen.getByRole('slider', { name: 'Exposición' }), { target: { value: '10' } })
    const punto = tarjeta('Luz').querySelector('.editor-foto__editado')
    expect(punto).not.toBeNull()
    expect(punto).toHaveAttribute('aria-hidden', 'true')
    const descripcion = document.getElementById(cabecera('Luz').getAttribute('aria-describedby'))
    expect(descripcion).toHaveTextContent('Editado')
    // el nombre accesible del titulo no cambia
    expect(screen.getByRole('heading', { name: 'Luz' })).toBeInTheDocument()
    expect(tarjeta('Color').querySelector('.editor-foto__editado')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer luz' }))
    expect(tarjeta('Luz').querySelector('.editor-foto__editado')).toBeNull()
  })

  it('el indicador sigue visible aunque el grupo este plegado, y tambien en filtros y recorte', async () => {
    await abrir()
    await userEvent.click(screen.getByRole('button', { name: 'Cálido' }))
    expect(cabecera('Filtros')).toHaveAttribute('aria-expanded', 'false')
    expect(tarjeta('Filtros').querySelector('.editor-foto__editado')).not.toBeNull()
    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '2' } })
    expect(tarjeta('Recorte 4:5').querySelector('.editor-foto__editado')).not.toBeNull()
  })

  it('el Restablecer de cada grupo vive dentro de su cuerpo plegable', async () => {
    await abrir()
    const reset = screen.getByRole('button', { name: 'Restablecer luz' })
    expect(cuerpo('Luz')).toContainElement(reset)
    expect(cabecera('Luz')).not.toContainElement(reset)
  })

  it('las tarjetas creativas se abren solas al elegir su herramienta', async () => {
    await abrir()
    await userEvent.click(barraBtn('Texto'))
    expect(cabecera('Texto')).toHaveAttribute('aria-expanded', 'true')
    expect(cabecera('Capas')).toHaveAttribute('aria-expanded', 'true')
  })

  it('en escritorio Filtros esta siempre abierto y sin chevron; las demas siguen plegables', async () => {
    useEscritorio.mockReturnValue(true)
    await abrir()
    const titulo = screen.getByRole('heading', { name: 'Filtros' })
    expect(titulo.querySelector('button')).toBeNull()
    expect(titulo.querySelector('.editor-foto__chevron')).toBeNull()
    expect(tarjeta('Filtros')).toHaveAttribute('data-abierta', 'true')
    expect(tarjeta('Filtros').querySelector('[aria-expanded]')).toBeNull()
    for (const nombre of ['Recorte 4:5', 'Luz', 'Color', 'Detalle', 'Curvas']) expect(cabecera(nombre), nombre).toHaveAttribute('aria-expanded')
    expect(cabecera('Luz')).toHaveAttribute('aria-expanded', 'false')
  })

  it('en movil Filtros tambien se pliega', async () => {
    await abrir()
    expect(cabecera('Filtros')).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(cabecera('Filtros'))
    expect(cabecera('Filtros')).toHaveAttribute('aria-expanded', 'true')
  })
})
