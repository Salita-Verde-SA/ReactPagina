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

describe('AlbumFototeca (pila)', () => {
  it('muestra la portada al frente con las de atrás asomando, nombre accesible y título debajo', () => {
    dibujar()
    expect(pila()).toHaveAccessibleName('Abrir álbum Verano, 3 fotos')
    const imagenes = pila().querySelectorAll('img')
    expect(imagenes).toHaveLength(3)
    expect(imagenes[0]).toHaveAttribute('alt', 'Playa')
    expect(imagenes[0]).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/a')
    expect(Array.from(pila().querySelectorAll('.perfil-album__tarjeta')).map((t) => t.style.getPropertyValue('--i'))).toEqual(['0', '1', '2'])
    expect(screen.getByText('Verano', { selector: 'p' })).toBeInTheDocument()
  })

  it('dibuja como máximo 4 tarjetas aunque haya 10 fotos', () => {
    dibujar({ album: album({ fotos: Array.from({ length: 10 }, (_, i) => foto(`f${i}`)) }) })
    expect(pila().querySelectorAll('img')).toHaveLength(4)
    expect(pila()).toHaveAccessibleName('Abrir álbum Verano, 10 fotos')
  })

  it('la pila es estática: ni el puntero ni el foco la abren en abanico', async () => {
    dibujar()
    await userEvent.hover(pila())
    expect(document.querySelector('[data-abierto]')).toBeNull()
    expect(pila().querySelector('.perfil-album__chip')).toBeNull()
    await userEvent.tab()
    expect(pila()).toHaveFocus()
    expect(document.querySelector('[data-abierto]')).toBeNull()
  })

  it('dibuja el trazo de contorno (dos mitades que salen del centro de abajo), decorativo', () => {
    dibujar()
    const trazo = pila().querySelector('svg.perfil-album__trazo')
    expect(trazo).toHaveAttribute('aria-hidden', 'true')
    const mitades = trazo.querySelectorAll('path')
    expect(mitades).toHaveLength(2)
    mitades.forEach((m) => expect(m).toHaveAttribute('pathLength', '1'))
    expect(mitades[0].getAttribute('d')).toMatch(/^M66 131 H9/)
    expect(mitades[1].getAttribute('d')).toMatch(/^M66 131 H123/)
  })

  it('un clic abre el visor del álbum con su índice, y Enter también', async () => {
    const { onAbrir } = dibujar({ album: album({ indice: 2 }) })
    await userEvent.click(pila())
    expect(onAbrir).toHaveBeenCalledWith(2)
    await userEvent.keyboard('{Enter}')
    expect(onAbrir).toHaveBeenCalledTimes(2)
  })

  it('un toque abre el visor de una vez (sin segundo toque)', () => {
    const { onAbrir } = dibujar()
    fireEvent.pointerDown(pila(), { pointerType: 'touch' })
    fireEvent.click(pila())
    expect(onAbrir).toHaveBeenCalledTimes(1)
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
