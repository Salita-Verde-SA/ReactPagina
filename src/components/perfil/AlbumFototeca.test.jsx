import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import AlbumFototeca from './AlbumFototeca'

const foto = (id, leyenda = null) => ({ id, url: `/api/usuarios/u1/fototeca/fotos/${id}`, ancho: 4, alto: 5, leyenda })
const album = (extra = {}) => ({
  id: 'a1', titulo: 'Verano', salida: null, fecha: '2026-11-20', cantidad: 3, portada: foto('f1'), primeras: [foto('f1'), foto('f2'), foto('f3')], estado: 'VISIBLE', ...extra,
})

describe('AlbumFototeca', () => {
  it('dibuja la portada al frente y las demás detrás, con el chip de título y fecha', () => {
    render(<AlbumFototeca album={album({ portada: foto('f2') })} onAbrir={() => {}} />)
    const imgs = [...document.querySelectorAll('.perfil-album__tarjeta img')]
    expect(imgs.map((i) => i.getAttribute('src'))).toEqual([
      '/api/usuarios/u1/fototeca/fotos/f2',
      '/api/usuarios/u1/fototeca/fotos/f1',
      '/api/usuarios/u1/fototeca/fotos/f3',
    ])
    expect(screen.getByText('Verano')).toBeInTheDocument()
    expect(screen.getByText('20 nov')).toBeInTheDocument()
  })

  it('tiene nombre accesible con el título y la cantidad, y avisa al tocarlo', async () => {
    const onAbrir = vi.fn()
    const a = album()
    render(<AlbumFototeca album={a} onAbrir={onAbrir} />)
    await userEvent.click(screen.getByRole('button', { name: 'Abrir álbum Verano, 3 fotos' }))
    expect(onAbrir).toHaveBeenCalledWith(a)
  })

  it('sin título propio usa el de la salida', () => {
    render(<AlbumFototeca album={album({ titulo: null, salida: { publicacionId: 'p', titulo: 'Noche de rock' } })} onAbrir={() => {}} />)
    expect(screen.getByText('Noche de rock')).toBeInTheDocument()
  })

  it('un álbum vacío muestra una tarjeta vacía en vez de una foto', () => {
    render(<AlbumFototeca album={album({ cantidad: 0, portada: null, primeras: [] })} propia onAbrir={() => {}} />)
    expect(screen.getByRole('button', { name: 'Abrir álbum Verano, sin fotos' })).toBeInTheDocument()
    expect(document.querySelectorAll('.perfil-album__tarjeta img')).toHaveLength(0)
    expect(document.querySelector('.perfil-album__tarjeta--vacia')).not.toBeNull()
  })

  it('la dueña ve el aviso si nadie más lo ve; los demás nunca', () => {
    const { rerender } = render(<AlbumFototeca album={album({ estado: 'OCULTO_POR_ASISTENCIA' })} propia onAbrir={() => {}} />)
    expect(screen.getByText('Solo vos')).toBeInTheDocument()
    expect(document.querySelector('.perfil-album__aviso')).toHaveAttribute('title', expect.stringContaining('ocultaste tu asistencia'))
    rerender(<AlbumFototeca album={album({ estado: 'SIN_ASISTENCIA' })} propia onAbrir={() => {}} />)
    expect(document.querySelector('.perfil-album__aviso')).toHaveAttribute('title', expect.stringContaining('ya no figurás'))
    rerender(<AlbumFototeca album={album({ estado: 'OCULTO_POR_ASISTENCIA' })} onAbrir={() => {}} />)
    expect(screen.queryByText('Solo vos')).toBeNull()
    rerender(<AlbumFototeca album={album({ estado: 'VISIBLE' })} propia onAbrir={() => {}} />)
    expect(screen.queryByText('Solo vos')).toBeNull()
  })

  it('la dueña tiene "•••" con los ajustes del álbum; elegir uno avisa la acción sin abrir el álbum', async () => {
    const onAbrir = vi.fn()
    const onAccion = vi.fn()
    const a = album()
    render(<AlbumFototeca album={a} propia onAbrir={onAbrir} onAccion={onAccion} />)
    await userEvent.click(screen.getByRole('button', { name: 'Opciones del álbum Verano' }))
    const opciones = screen.getAllByRole('menuitem').map((b) => b.textContent)
    expect(opciones).toEqual(['Agregar fotos', 'Editar álbum', 'Organizar fotos', 'Ver todas las fotos', 'Eliminar álbum'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar álbum' }))
    expect(onAccion).toHaveBeenCalledWith(a, 'editar')
    expect(onAbrir).not.toHaveBeenCalled()
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('las demás personas no ven el "•••"', () => {
    render(<AlbumFototeca album={album()} onAbrir={() => {}} onAccion={() => {}} />)
    expect(screen.queryByRole('button', { name: /Opciones del álbum/ })).toBeNull()
  })
})

