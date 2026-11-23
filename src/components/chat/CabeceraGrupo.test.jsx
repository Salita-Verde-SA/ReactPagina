import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (ruta) => `/api${ruta}`, ApiError: class ApiError extends Error {} }))

import CabeceraGrupo from './CabeceraGrupo'

const persona = (id, nombre) => ({ id, username: nombre.toLowerCase(), nombre, apellido: '', fotoPerfil: '' })
const resumen = (extra = {}) => ({
  nombre: 'Previa sábado',
  tieneFoto: false,
  fotoVersion: null,
  cantidadMiembros: 4,
  avatares: [persona('b', 'Beto'), persona('c', 'Cris')],
  soyAdmin: false,
  ...extra,
})

const montar = (props = {}) =>
  render(
    <MemoryRouter>
      <CabeceraGrupo id="g1" grupo={resumen()} onAbrir={vi.fn()} {...props} />
    </MemoryRouter>
  )

describe('CabeceraGrupo', () => {
  it('muestra el nombre, la cantidad de personas y avatares apilados', () => {
    montar()
    expect(screen.getByText('Previa sábado')).toBeInTheDocument()
    expect(screen.getByText('4 personas')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Previa sábado' })).toBeInTheDocument()
  })

  it('con foto muestra la foto con su versión en lugar de los avatares', () => {
    montar({ grupo: resumen({ tieneFoto: true, fotoVersion: 'v2' }) })
    expect(screen.getByRole('img', { name: 'Previa sábado' })).toHaveAttribute('src', '/api/conversaciones/g1/foto?v=v2')
    expect(screen.queryByRole('group')).toBeNull()
  })

  it('es un botón con nombre accesible que abre la hoja de integrantes', async () => {
    const onAbrir = vi.fn()
    montar({ onAbrir })
    await userEvent.click(screen.getByRole('button', { name: /Ver integrantes del grupo/ }))
    expect(onAbrir).toHaveBeenCalledTimes(1)
  })

  it('una sola persona usa el singular', () => {
    montar({ grupo: resumen({ cantidadMiembros: 1, avatares: [] }) })
    expect(screen.getByText('1 persona')).toBeInTheDocument()
  })
})
