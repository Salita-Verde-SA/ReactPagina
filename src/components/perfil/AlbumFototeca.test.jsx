import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('../../services/fototecaService', () => ({
  FototecaService: { urlFoto: (f) => `/api${f.url.replace(/^\/api/, '')}` },
}))

import AlbumFototeca from './AlbumFototeca'

const foto = (id, leyenda = null) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 4, alto: 3, leyenda })
const album = (extra = {}) => ({ indice: 0, titulo: 'Verano', fotos: [foto('a', 'Playa'), foto('b'), foto('c')], ...extra })

function dibujar(props = {}) {
  const onAbrir = vi.fn()
  const onTitular = vi.fn().mockResolvedValue(undefined)
  render(<AlbumFototeca album={album()} onAbrir={onAbrir} onTitular={onTitular} {...props} />)
  return { onAbrir, onTitular }
}

const pila = () => screen.getByRole('button', { name: /^Abrir álbum/ })
const abierto = () => pila().closest('[data-abierto]').getAttribute('data-abierto')

describe('AlbumFototeca (pila)', () => {
  it('en reposo muestra la portada al frente, plegado, con nombre accesible y título debajo', () => {
    dibujar()
    expect(pila()).toHaveAccessibleName('Abrir álbum Verano, 3 fotos')
    expect(abierto()).toBe('false')
    const imagenes = pila().querySelectorAll('img')
    expect(imagenes).toHaveLength(3)
    expect(imagenes[0]).toHaveAttribute('alt', 'Playa')
    expect(imagenes[0]).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/a')
    expect(screen.getByText('Verano', { selector: 'p' })).toBeInTheDocument()
  })

  it('dibuja como máximo 4 tarjetas aunque haya 10 fotos', () => {
    dibujar({ album: album({ fotos: Array.from({ length: 10 }, (_, i) => foto(`f${i}`)) }) })
    expect(pila().querySelectorAll('img')).toHaveLength(4)
    expect(pila()).toHaveAccessibleName('Abrir álbum Verano, 10 fotos')
  })

  it('con el puntero encima se abre en abanico y muestra el chip con el título; al salir se pliega', async () => {
    dibujar()
    await userEvent.hover(pila())
    expect(abierto()).toBe('true')
    expect(pila().querySelector('.perfil-album__chip')).toHaveTextContent('Verano')
    await userEvent.unhover(pila())
    expect(abierto()).toBe('false')
  })

  it('con foco de teclado se abre, y Enter abre el visor', async () => {
    const { onAbrir } = dibujar()
    await userEvent.tab()
    expect(pila()).toHaveFocus()
    expect(abierto()).toBe('true')
    await userEvent.keyboard('{Enter}')
    expect(onAbrir).toHaveBeenCalledWith(0)
  })

  it('el clic con mouse abre el visor del álbum', async () => {
    const { onAbrir } = dibujar({ album: album({ indice: 2 }) })
    await userEvent.click(pila())
    expect(onAbrir).toHaveBeenCalledWith(2)
  })

  it('en táctil el primer toque abre el abanico y el segundo abre el visor', () => {
    const { onAbrir } = dibujar()
    fireEvent.pointerDown(pila(), { pointerType: 'touch' })
    fireEvent.click(pila())
    expect(onAbrir).not.toHaveBeenCalled()
    expect(abierto()).toBe('true')
    fireEvent.pointerDown(pila(), { pointerType: 'touch' })
    fireEvent.click(pila())
    expect(onAbrir).toHaveBeenCalledTimes(1)
  })

  it('al perder el foco se pliega', () => {
    dibujar()
    fireEvent.pointerDown(pila(), { pointerType: 'touch' })
    fireEvent.click(pila())
    fireEvent.blur(pila())
    expect(abierto()).toBe('false')
  })
})

describe('AlbumFototeca (título)', () => {
  it('sin título: la dueña ve "Álbum n" atenuado y los demás nada', () => {
    const { unmount } = render(<AlbumFototeca album={album({ titulo: null, indice: 1 })} onAbrir={vi.fn()} propia onTitular={vi.fn()} />)
    expect(screen.getByText('Álbum 2', { selector: 'p' })).toHaveClass('perfil-album__titulo--vacio')
    expect(screen.getByRole('button', { name: /^Abrir álbum Álbum 2/ })).toBeInTheDocument()
    unmount()
    render(<AlbumFototeca album={album({ titulo: null })} onAbrir={vi.fn()} />)
    expect(document.querySelector('.perfil-album__titulo')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cambiar el título del álbum' })).toBeNull()
  })

  it('el lápiz edita en el lugar con máximo 40 y Enter guarda (recortado)', async () => {
    const { onTitular } = dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el título del álbum' }))
    const campo = screen.getByRole('textbox', { name: 'Título del álbum' })
    expect(campo).toHaveValue('Verano')
    expect(campo).toHaveAttribute('maxlength', '40')
    await userEvent.clear(campo)
    await userEvent.type(campo, ' Invierno {Enter}')
    await waitFor(() => expect(onTitular).toHaveBeenCalledWith(0, 'Invierno'))
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('Escape cancela sin llamar al servidor y si falla muestra el error y sigue editando', async () => {
    const onTitular = vi.fn().mockRejectedValue(new Error('El título no puede superar los 40 caracteres'))
    dibujar({ propia: true, onTitular })
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el título del álbum' }))
    await userEvent.type(screen.getByRole('textbox'), 'x{Escape}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onTitular).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el título del álbum' }))
    await userEvent.type(screen.getByRole('textbox'), 'x{Enter}')
    expect(await screen.findByText('El título no puede superar los 40 caracteres')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
  })
})
