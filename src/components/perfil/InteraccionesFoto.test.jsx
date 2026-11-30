import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))

import AmigosMeGustaFoto from './AmigosMeGustaFoto'
import AccionesFoto from './AccionesFoto'
import ConteoMeGustaFoto from './ConteoMeGustaFoto'
import ConteoComentariosFoto from './ConteoComentariosFoto'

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

  it('abajo solo están el corazón y "Comentarios": el conteo ya no va junto al corazón', () => {
    dibujar({ cantidad: 4 })
    expect(screen.getAllByRole('button')).toHaveLength(2)
    expect(screen.queryByText('4')).toBeNull()
  })

  it('deshabilitado mientras carga el estado', () => {
    dibujar({ deshabilitado: true })
    expect(screen.getByRole('button', { name: 'Me gusta' })).toBeDisabled()
  })
})

describe('ConteoMeGustaFoto', () => {
  it('muestra el total para cualquiera que vea la foto (texto, no control)', () => {
    render(<ConteoMeGustaFoto cantidad={24} />)
    expect(screen.getByText('24')).toBeInTheDocument()
    expect(screen.getByText('Les gustó a 24 personas')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('con uno usa el singular', () => {
    render(<ConteoMeGustaFoto cantidad={1} />)
    expect(screen.getByText('Les gustó a 1 persona')).toBeInTheDocument()
  })

  it('con 0 o sin dato no se dibuja', () => {
    const { container, rerender } = render(<ConteoMeGustaFoto cantidad={0} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<ConteoMeGustaFoto cantidad={undefined} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('la dueña lo toca para abrir "Les gustó"', async () => {
    const onAbrir = vi.fn()
    render(<ConteoMeGustaFoto cantidad={4} onAbrir={onAbrir} />)
    const boton = screen.getByRole('button', { name: 'Les gustó a 4 personas. Ver quiénes' })
    expect(boton).toHaveTextContent('4')
    await userEvent.click(boton)
    expect(onAbrir).toHaveBeenCalled()
  })
})

describe('ConteoComentariosFoto', () => {
  it('muestra el número junto al ícono de comentarios y abre los comentarios al tocarlo', async () => {
    const onAbrir = vi.fn()
    render(<ConteoComentariosFoto cantidad={5} onAbrir={onAbrir} />)
    const boton = screen.getByRole('button', { name: '5 comentarios. Ver comentarios' })
    expect(boton).toHaveTextContent('5')
    await userEvent.click(boton)
    expect(onAbrir).toHaveBeenCalled()
  })

  it('con uno usa el singular', () => {
    render(<ConteoComentariosFoto cantidad={1} onAbrir={() => {}} />)
    expect(screen.getByRole('button', { name: '1 comentario. Ver comentarios' })).toBeInTheDocument()
  })

  it('con 0 o sin dato no se dibuja', () => {
    const { container, rerender } = render(<ConteoComentariosFoto cantidad={0} onAbrir={() => {}} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<ConteoComentariosFoto cantidad={undefined} onAbrir={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
})
