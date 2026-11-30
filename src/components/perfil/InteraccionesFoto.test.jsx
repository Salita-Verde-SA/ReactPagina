import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import AmigosMeGustaFoto from './AmigosMeGustaFoto'
import AccionesFoto from './AccionesFoto'

const persona = (id, nombre) => ({ id, nombre, username: nombre.toLowerCase(), fotoPerfil: '' })

describe('AmigosMeGustaFoto', () => {
  it('con cinco amigos muestra 3 avatares, "+2" y el texto con "4 amigos más"', () => {
    const amigos = { cantidad: 5, muestra: [persona('a', 'Ana'), persona('b', 'Bruno'), persona('c', 'Caro')] }
    render(<AmigosMeGustaFoto amigos={amigos} />)
    expect(screen.getAllByRole('img')).toHaveLength(3)
    expect(screen.getByText('+2')).toBeInTheDocument()
    expect(screen.getByText('A Ana y 4 amigos más les gustó')).toBeInTheDocument()
  })

  it('el texto es también el nombre accesible del conjunto (en móvil se oculta a la vista)', () => {
    render(<AmigosMeGustaFoto amigos={{ cantidad: 2, muestra: [persona('a', 'Ana'), persona('b', 'Bruno')] }} />)
    expect(screen.getByRole('group', { name: 'A Ana y Bruno les gustó' })).toBeInTheDocument()
  })

  it('con un solo amigo usa el singular', () => {
    render(<AmigosMeGustaFoto amigos={{ cantidad: 1, muestra: [persona('a', 'Ana')] }} />)
    expect(screen.getByText('A Ana le gustó')).toBeInTheDocument()
  })

  it('con cantidad 0, vacío o sin datos no dibuja nada', () => {
    const { container, rerender } = render(<AmigosMeGustaFoto amigos={{ cantidad: 0, muestra: [] }} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<AmigosMeGustaFoto amigos={undefined} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('no es un control: no tiene botones ni enlaces', () => {
    render(<AmigosMeGustaFoto amigos={{ cantidad: 1, muestra: [persona('a', 'Ana')] }} />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('AccionesFoto', () => {
  const dibujar = (props = {}) => {
    const acciones = { onMeGusta: vi.fn(), onComentarios: vi.fn(), onVerMeGusta: vi.fn() }
    render(<AccionesFoto meGusta={false} {...acciones} {...props} />)
    return { ...acciones, ...props }
  }

  it('el corazón es un botón con aria-pressed y su etiqueta cambia al activarse', async () => {
    const { onMeGusta } = dibujar()
    const boton = screen.getByRole('button', { name: 'Me gusta' })
    expect(boton).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(boton)
    expect(onMeGusta).toHaveBeenCalledTimes(1)
  })

  it('con me gusta dado: pulsado, "Quitar me gusta" y marcado como activo', () => {
    dibujar({ meGusta: true })
    const boton = screen.getByRole('button', { name: 'Quitar me gusta' })
    expect(boton).toHaveAttribute('aria-pressed', 'true')
    expect(boton.className).toMatch(/activa/)
  })

  it('"Comentarios" abre la hoja', async () => {
    const { onComentarios } = dibujar()
    await userEvent.click(screen.getByRole('button', { name: 'Comentarios' }))
    expect(onComentarios).toHaveBeenCalled()
  })

  it('un tercero no ve ningún número junto al corazón', () => {
    dibujar({ cantidad: undefined })
    expect(screen.queryByText(/^\d+$/)).toBeNull()
    expect(screen.queryByRole('button', { name: /Les gustó/ })).toBeNull()
  })

  it('la dueña ve el conteo y toca para abrir "Les gustó"', async () => {
    const { onVerMeGusta } = dibujar({ cantidad: 4 })
    const conteo = screen.getByRole('button', { name: 'Les gustó a 4 personas. Ver quiénes' })
    expect(conteo).toHaveTextContent('4')
    await userEvent.click(conteo)
    expect(onVerMeGusta).toHaveBeenCalled()
  })

  it('con conteo 0 la dueña no tiene lista que abrir', () => {
    dibujar({ cantidad: 0 })
    expect(screen.queryByRole('button', { name: /Ver quiénes/ })).toBeNull()
  })

  it('deshabilitado mientras carga el estado', () => {
    dibujar({ deshabilitado: true })
    expect(screen.getByRole('button', { name: 'Me gusta' })).toBeDisabled()
  })
})
