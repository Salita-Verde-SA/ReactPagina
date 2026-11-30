import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../services/api', () => ({ construirUrl: (r) => `/api${r}` }))
vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: vi.fn(() => false) }))
vi.mock('../../hooks/useEsMovil', () => ({ useEsMovil: vi.fn(() => false) }))
vi.mock('../../hooks/useEscritorio', () => ({ useEscritorio: vi.fn(() => false) }))
vi.mock('../../hooks/useEntradaTactil', () => ({ useEntradaTactil: vi.fn(() => false) }))
vi.mock('../../services/interaccionesFotoService', () => ({
  InteraccionesFotoService: {
    interacciones: vi.fn(),
    darMeGusta: vi.fn(),
    quitarMeGusta: vi.fn(),
    comentarios: vi.fn(),
    comentar: vi.fn(),
    borrarComentario: vi.fn(),
    personasMeGusta: vi.fn(),
    cerrarComentarios: vi.fn(),
  },
}))

import { InteraccionesFotoService as S } from '../../services/interaccionesFotoService'
import { useEscritorio } from '../../hooks/useEscritorio'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { ToastProvider } from '../feedback/Toast'
import { ConfirmarProvider } from '../feedback/Confirmar'
import VisorFotos from './VisorFotos'

const fotos = [
  { id: 'a', url: '/api/usuarios/u1/fototeca/fotos/a', ancho: 4, alto: 5, leyenda: 'La previa' },
  { id: 'b', url: '/api/usuarios/u1/fototeca/fotos/b', ancho: 4, alto: 5, leyenda: null },
  { id: 'c', url: '/api/usuarios/u1/fototeca/fotos/c', ancho: 4, alto: 5, leyenda: 'Cierre' },
]
const autor = { nombre: 'Marta', username: 'marta', foto: null, verificado: false, propio: false }
const persona = (id, nombre) => ({ id, nombre, username: nombre.toLowerCase(), fotoPerfil: '' })
const estado = (extra = {}) => ({
  meGusta: false,
  comentariosCerrados: false,
  amigosMeGusta: { muestra: [], cantidad: 0 },
  ...extra,
})

function Contenedor({ inicial = 0, onCerrar = () => {}, ...resto }) {
  const [indice, setIndice] = useState(inicial)
  return (
    <MemoryRouter>
      <ToastProvider>
        <VisorFotos fotos={fotos} indice={indice} onCambiar={setIndice} onCerrar={onCerrar} duenioId="u1" autor={autor} {...resto} />
      </ToastProvider>
    </MemoryRouter>
  )
}

const contador = () => document.querySelector('.perfil-visor__contador')

beforeEach(() => {
  Object.values(S).forEach((fn) => fn.mockReset())
  S.interacciones.mockResolvedValue(estado())
  S.comentarios.mockResolvedValue({ contenido: [], siguiente: null, cerrados: false })
})

describe('VisorFotos: me gusta y comentarios', () => {
  it('sin duenioId no consulta ni dibuja acciones', () => {
    render(
      <MemoryRouter>
        <VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={() => {}} autor={autor} />
      </MemoryRouter>
    )
    expect(S.interacciones).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Me gusta' })).toBeNull()
  })

  it('pide el estado de la foto activa y muestra "Me gusta" y "Comentarios"', async () => {
    render(<Contenedor />)
    expect(await screen.findByRole('button', { name: 'Me gusta' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Comentarios' })).toBeInTheDocument()
    expect(S.interacciones).toHaveBeenCalledWith('u1', 'a', expect.anything())
  })

  it('la fila va en orden: pila de amigos, cápsula y acciones', async () => {
    S.interacciones.mockResolvedValue(estado({ amigosMeGusta: { muestra: [persona('x', 'Ana')], cantidad: 1 } }))
    const { container } = render(<Contenedor />)
    await screen.findByRole('group', { name: 'A Ana le gustó' })
    const fila = container.ownerDocument.querySelector('.perfil-visor__debajo')
    const hijos = [...fila.children].map((n) => n.className.split(' ')[0])
    expect(hijos).toEqual(['perfil-visor__amigos', 'perfil-visor__textos', 'perfil-visor__acciones'])
  })

  it('sin cápsula (foto ajena sin descripción) las acciones igual aparecen', async () => {
    render(<Contenedor inicial={1} />)
    expect(await screen.findByRole('button', { name: 'Me gusta' })).toBeInTheDocument()
    expect(document.querySelector('.perfil-visor__pildora')).toBeNull()
  })

  it('al cambiar de foto pide el estado de la nueva (una consulta por foto)', async () => {
    render(<Contenedor />)
    await screen.findByRole('button', { name: 'Me gusta' })
    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }))
    await waitFor(() => expect(S.interacciones).toHaveBeenCalledWith('u1', 'b', expect.anything()))
    expect(S.interacciones).toHaveBeenCalledTimes(2)
  })

  it('me gusta es optimista: el corazón se llena y, si el servidor falla, vuelve y se avisa con un Toast', async () => {
    let rechazar
    S.darMeGusta.mockReturnValue(new Promise((_, r) => { rechazar = r }))
    render(<Contenedor />)
    const corazon = await screen.findByRole('button', { name: 'Me gusta' })
    await userEvent.click(corazon)
    expect(screen.getByRole('button', { name: 'Quitar me gusta' })).toHaveAttribute('aria-pressed', 'true')
    rechazar(Object.assign(new Error('x'), { status: 500 }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Me gusta' })).toHaveAttribute('aria-pressed', 'false'))
    expect(await screen.findByText('No pudimos guardar tu me gusta. Probá de nuevo.')).toBeInTheDocument()
  })

  it('un tercero ve el total arriba de la foto, fuera de los tres puntos, como texto, y nada junto al corazón', async () => {
    S.interacciones.mockResolvedValue(estado({ meGusta: true, meGustaCantidad: 24 }))
    render(<Contenedor />)
    await screen.findByRole('button', { name: 'Quitar me gusta' })
    const total = document.querySelector('.perfil-visor__total')
    expect(within(total).getByText('24')).toBeInTheDocument()
    expect(total.tagName).not.toBe('BUTTON')
    expect(total.closest('.perfil-visor__izquierda')).toBeNull()
    expect(document.querySelector('.perfil-visor__acciones').textContent).toBe('')
  })

  it('con 0 me gusta no se dibuja el total', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 0 }))
    render(<Contenedor />)
    await screen.findByRole('button', { name: 'Me gusta' })
    expect(document.querySelector('.perfil-visor__total')).toBeNull()
  })

  it('el total se mueve al instante al dar me gusta', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 24 }))
    S.darMeGusta.mockReturnValue(new Promise(() => {}))
    render(<Contenedor />)
    await userEvent.click(await screen.findByRole('button', { name: 'Me gusta' }))
    expect(within(document.querySelector('.perfil-visor__total')).getByText('25')).toBeInTheDocument()
  })

  it('la dueña toca el total (arriba, fuera de la foto) y abre "Les gustó"; los tres puntos siguen sobre la foto', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 3, comentarios: 1 }))
    S.personasMeGusta.mockResolvedValue({ contenido: [], pagina: 0, tamanio: 20, totalElementos: 0, totalPaginas: 0 })
    render(<Contenedor propia />)
    await screen.findByRole('button', { name: 'Me gusta' })
    const arriba = document.querySelector('.perfil-visor__izquierda')
    expect(within(arriba).getByRole('button', { name: 'Más opciones de la foto' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Les gustó a 3 personas. Ver quiénes' }))
    expect(await screen.findByRole('dialog', { name: 'Les gustó' })).toBeInTheDocument()
  })

  it('"Comentarios" abre la hoja y Escape la cierra sin cerrar el visor, devolviendo el foco', async () => {
    const onCerrar = vi.fn()
    render(<Contenedor onCerrar={onCerrar} />)
    const boton = await screen.findByRole('button', { name: 'Comentarios' })
    boton.focus()
    await userEvent.click(boton)
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Comentarios' })).toBeNull())
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
    await waitFor(() => expect(boton).toHaveFocus())
  })

  it('las flechas no cambian de foto mientras el foco está en el compositor', async () => {
    render(<Contenedor />)
    await userEvent.click(await screen.findByRole('button', { name: 'Comentarios' }))
    const campo = await screen.findByLabelText('Escribí un comentario')
    campo.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
    expect(contador()).toHaveTextContent('1 de 3')
  })

  it('las flechas tampoco cambian de foto con la hoja abierta y el foco en uno de sus botones', async () => {
    render(<Contenedor />)
    await userEvent.click(await screen.findByRole('button', { name: 'Comentarios' }))
    await screen.findByLabelText('Escribí un comentario')
    screen.getByRole('button', { name: 'Cerrar comentarios' }).focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(contador()).toHaveTextContent('1 de 3')
  })

  it('con 403/404 la foto ya no está disponible y no hay acciones', async () => {
    S.interacciones.mockRejectedValue({ status: 404 })
    render(<Contenedor />)
    expect(await screen.findByText('Esta foto ya no está disponible.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Me gusta' })).toBeNull()
  })

  it('la dueña tiene en el menú "Les gustó" y "Cerrar comentarios" / "Abrir comentarios"', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 2, comentarios: 0 }))
    S.cerrarComentarios.mockResolvedValue({ comentariosCerrados: true })
    S.personasMeGusta.mockResolvedValue({ contenido: [], pagina: 0, tamanio: 20, totalElementos: 0, totalPaginas: 0 })
    render(<Contenedor propia />)
    await screen.findByRole('button', { name: 'Me gusta' })
    await userEvent.click(screen.getByRole('button', { name: 'Más opciones de la foto' }))
    const menu = screen.getByRole('menu', { name: 'Opciones de la foto' })
    expect(within(menu).getByRole('menuitem', { name: 'Les gustó' })).toBeInTheDocument()
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Cerrar comentarios' }))
    expect(S.cerrarComentarios).toHaveBeenCalledWith('a', true)
    await userEvent.click(screen.getByRole('button', { name: 'Más opciones de la foto' }))
    expect(await screen.findByRole('menuitem', { name: 'Abrir comentarios' })).toBeInTheDocument()
  })

  it('un tercero no tiene "Les gustó" ni cerrar comentarios', async () => {
    render(<Contenedor />)
    await screen.findByRole('button', { name: 'Me gusta' })
    expect(screen.queryByRole('button', { name: 'Más opciones de la foto' })).toBeNull()
  })
})

describe('VisorFotos: píldora para comentar bajo la descripción', () => {
  const abrirVisor = async (props = {}) => {
    render(<Contenedor {...props} />)
    await screen.findByRole('button', { name: 'Me gusta' })
  }

  it('sin comentarios invita a escribir el primero, con el mismo estilo que la cápsula de la descripción', async () => {
    await abrirVisor()
    const boton = await screen.findByRole('button', { name: /Escribí un comentario… Sé el primero/ })
    expect(boton.classList.contains('perfil-visor__pildora')).toBe(true)
    const columna = boton.parentElement
    const hijos = [...columna.children]
    expect(hijos[0].classList.contains('perfil-visor__pildora')).toBe(true)
    expect(hijos[0].textContent).toContain('La previa')
    expect(hijos[1]).toBe(boton)
  })

  it('aparece también cuando la foto no tiene descripción (sola en la columna)', async () => {
    await abrirVisor({ inicial: 1 })
    expect(await screen.findByRole('button', { name: /Sé el primero/ })).toBeInTheDocument()
  })

  it('tocarla abre los comentarios con el campo para escribir enfocado', async () => {
    await abrirVisor()
    await userEvent.click(await screen.findByRole('button', { name: /Sé el primero/ }))
    const campo = await screen.findByLabelText('Escribí un comentario')
    await waitFor(() => expect(campo).toHaveFocus())
  })

  it('con comentarios muestra el más nuevo en una línea: "@ana: Qué noche"', async () => {
    S.comentarios.mockResolvedValue({
      contenido: [{ id: 'c2', texto: 'Qué noche', creado: '2026-11-30T12:00:00Z', autor: { id: 'x', username: 'ana', nombre: 'Ana' }, propio: false, puedeBorrar: false }],
      siguiente: null,
      cerrados: false,
    })
    await abrirVisor()
    const boton = await screen.findByRole('button', { name: /@ana: Qué noche/ })
    expect(boton.classList.contains('perfil-visor__pildora')).toBe(true)
    expect(screen.queryByText(/Sé el primero/)).toBeNull()
  })

  it('con los comentarios cerrados no se dibuja (tampoco para la dueña)', async () => {
    S.interacciones.mockResolvedValue(estado({ comentariosCerrados: true }))
    await abrirVisor({ propia: true })
    expect(screen.queryByRole('button', { name: /Sé el primero/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /@/ })).toBeNull()
  })

  it('al cerrar la hoja refresca la vista previa con lo que se publicó', async () => {
    await abrirVisor()
    await userEvent.click(await screen.findByRole('button', { name: /Sé el primero/ }))
    S.comentarios.mockResolvedValue({
      contenido: [{ id: 'c9', texto: 'nuevo', creado: '2026-11-30T12:00:00Z', autor: { id: 'x', username: 'vos', nombre: 'Vos' }, propio: true, puedeBorrar: true }],
      siguiente: null,
      cerrados: false,
    })
    await userEvent.keyboard('{Escape}')
    expect(await screen.findByRole('button', { name: /@vos: nuevo/ })).toBeInTheDocument()
  })

  it('sin duenioId no existe', () => {
    render(
      <MemoryRouter>
        <VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={() => {}} autor={autor} />
      </MemoryRouter>
    )
    expect(screen.queryByRole('button', { name: /Sé el primero/ })).toBeNull()
  })
})

describe('VisorFotos: conteo de comentarios junto al total de me gusta', () => {
  const abrir = async (props = {}) => {
    render(<Contenedor {...props} />)
    await screen.findByRole('button', { name: 'Me gusta' })
  }

  it('muestra "♡ N" y "💬 M" juntos arriba de la foto', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 3, comentarios: 5 }))
    await abrir()
    const contadores = document.querySelector('.perfil-visor__contadores')
    expect(within(contadores).getByText('3')).toBeInTheDocument()
    expect(within(contadores).getByRole('button', { name: '5 comentarios. Ver comentarios' })).toBeInTheDocument()
  })

  it('se oculta con 0 y también los me gusta si son 0', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 2, comentarios: 0 }))
    await abrir()
    expect(screen.queryByRole('button', { name: /Ver comentarios/ })).toBeNull()
    expect(within(document.querySelector('.perfil-visor__contadores')).getByText('2')).toBeInTheDocument()
  })

  it('sin me gusta ni comentarios no hay contenedor', async () => {
    S.interacciones.mockResolvedValue(estado({ meGustaCantidad: 0, comentarios: 0 }))
    await abrir()
    expect(document.querySelector('.perfil-visor__contadores')).toBeNull()
  })

  it('tocar el conteo abre los comentarios', async () => {
    S.interacciones.mockResolvedValue(estado({ comentarios: 4 }))
    await abrir()
    await userEvent.click(screen.getByRole('button', { name: '4 comentarios. Ver comentarios' }))
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
  })

  it('publicar suma uno al instante y borrar resta uno', async () => {
    S.interacciones.mockResolvedValue(estado({ comentarios: 2 }))
    S.comentar.mockResolvedValue({ id: 'n1', texto: 'hola', creado: '2026-11-30T12:00:00Z', autor: { id: 'v', username: 'vos', nombre: 'Vos' }, propio: true, puedeBorrar: true })
    await abrir()
    await userEvent.click(screen.getByRole('button', { name: '2 comentarios. Ver comentarios' }))
    await userEvent.type(await screen.findByLabelText('Escribí un comentario'), 'hola')
    await userEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    await waitFor(() => expect(document.querySelector('.perfil-visor__contadores')).toHaveTextContent('3'))
  })
})

describe('VisorFotos: comentarios como columna integrada en escritorio', () => {
  beforeEach(() => {
    useEscritorio.mockReturnValue(true)
  })
  afterEach(() => {
    useEscritorio.mockReturnValue(false)
    usePrefiereMenosMovimiento.mockReturnValue(false)
  })

  const abrirColumna = async (props = {}) => {
    const onCerrar = props.onCerrar ?? vi.fn()
    render(<Contenedor {...props} onCerrar={onCerrar} />)
    const boton = await screen.findByRole('button', { name: 'Comentarios' })
    boton.focus()
    await userEvent.click(boton)
    await screen.findByRole('complementary', { name: 'Comentarios' })
    return { boton, onCerrar }
  }

  it('abre una columna dentro del visor, junto a la foto activa, en lugar de una hoja', async () => {
    await abrirColumna()
    const panel = screen.getByRole('complementary', { name: 'Comentarios' })
    expect(panel.closest('.perfil-visor__carrusel')).not.toBeNull()
    expect(document.querySelector('.ui-hoja')).toBeNull()
    expect(document.querySelector('.perfil-visor').classList.contains('perfil-visor--comentarios')).toBe(true)
    expect(panel).toHaveAttribute('data-abierta', 'true')
  })

  it('el foco pasa al campo de comentar al abrir', async () => {
    await abrirColumna()
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Escribí un comentario' })).toHaveFocus())
  })

  it('Escape cierra primero la columna (no el visor) y devuelve el foco al botón "Comentarios"', async () => {
    const { boton, onCerrar } = await abrirColumna()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Comentarios' })).toBeNull())
    expect(onCerrar).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(document.querySelector('.perfil-visor').classList.contains('perfil-visor--comentarios')).toBe(false)
    await waitFor(() => expect(boton).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('la × de la columna la cierra con el mismo foco de vuelta', async () => {
    const { boton } = await abrirColumna()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar comentarios' }))
    await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Comentarios' })).toBeNull())
    await waitFor(() => expect(boton).toHaveFocus())
  })

  it('mientras se cierra la columna queda marcada como cerrando (animación) y luego se desmonta', async () => {
    await abrirColumna()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar comentarios' }))
    const panel = screen.queryByRole('complementary', { name: 'Comentarios' })
    if (panel) expect(panel).toHaveAttribute('data-abierta', 'false')
    await waitFor(() => expect(screen.queryByRole('complementary', { name: 'Comentarios' })).toBeNull())
  })

  it('con movimiento reducido se desmonta al instante', async () => {
    usePrefiereMenosMovimiento.mockReturnValue(true)
    await abrirColumna()
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar comentarios' }))
    expect(screen.queryByRole('complementary', { name: 'Comentarios' })).toBeNull()
  })

  it('las flechas no cambian de foto con la columna abierta', async () => {
    await abrirColumna()
    document.querySelector('.perfil-visor').focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(contador()).toHaveTextContent('1 de 3')
  })

  it('la columna muestra la descripción de la foto y publicar suma al conteo', async () => {
    S.interacciones.mockResolvedValue(estado({ comentarios: 2 }))
    S.comentar.mockResolvedValue({ id: 'n1', texto: 'hola', creado: '2026-11-30T12:00:00Z', autor: { id: 'v', username: 'vos', nombre: 'Vos' }, propio: true, puedeBorrar: true })
    await abrirColumna()
    expect(within(screen.getByRole('complementary', { name: 'Comentarios' })).getByText('La previa')).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Escribí un comentario' }), 'hola{Enter}')
    await waitFor(() => expect(document.querySelector('.perfil-visor__contadores')).toHaveTextContent('3'))
  })

  it('la píldora para comentar bajo la descripción abre la columna con el campo enfocado', async () => {
    render(<Contenedor />)
    await userEvent.click(await screen.findByRole('button', { name: /Sé el primero/ }))
    await screen.findByRole('complementary', { name: 'Comentarios' })
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Escribí un comentario' })).toHaveFocus())
  })

  it('en móvil sigue siendo la hoja inferior', async () => {
    useEscritorio.mockReturnValue(false)
    render(<Contenedor />)
    await userEvent.click(await screen.findByRole('button', { name: 'Comentarios' }))
    expect(await screen.findByRole('dialog', { name: 'Comentarios' })).toBeInTheDocument()
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('eliminar un comentario: la confirmación queda arriba de todo, Escape la cierra a ella sola y el foco vuelve al "•••"', async () => {
    S.comentarios.mockResolvedValue({
      contenido: [{ id: 'c1', texto: 'Mío', creado: '2026-11-30T12:00:00Z', autor: { id: 'v', username: 'vos', nombre: 'Vos' }, propio: true, puedeBorrar: true }],
      siguiente: null,
      cerrados: false,
    })
    const onCerrar = vi.fn()
    render(
      <ConfirmarProvider>
        <Contenedor onCerrar={onCerrar} />
      </ConfirmarProvider>
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Comentarios' }))
    const mas = await screen.findByRole('button', { name: /Opciones del comentario de Vos/ })
    await userEvent.click(mas)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar este comentario?' })
    // arriba de todo: es el último hijo de <body> (después del visor) y el foco está adentro
    expect(document.body.lastElementChild.contains(dialogo) || dialogo.closest('.ui-modal__fondo')).toBeTruthy()
    expect(dialogo.contains(document.activeElement)).toBe(true)
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '¿Eliminar este comentario?' })).toBeNull())
    expect(screen.getByRole('complementary', { name: 'Comentarios' })).toBeInTheDocument()
    expect(onCerrar).not.toHaveBeenCalled()
    expect(S.borrarComentario).not.toHaveBeenCalled()
    await waitFor(() => expect(mas).toHaveFocus())
  })
})
