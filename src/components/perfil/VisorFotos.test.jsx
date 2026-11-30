import { StrictMode, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

vi.mock('../../hooks/usePrefiereMenosMovimiento', () => ({ usePrefiereMenosMovimiento: vi.fn(() => false) }))
vi.mock('../../hooks/useEsMovil', () => ({ useEsMovil: vi.fn(() => false) }))
vi.mock('../../hooks/useEntradaTactil', () => ({ useEntradaTactil: vi.fn(() => false) }))

import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { useEsMovil } from '../../hooks/useEsMovil'
import { useEntradaTactil } from '../../hooks/useEntradaTactil'
import VisorFotos from './VisorFotos'

const fotos = [
  { id: 'a', url: '/api/usuarios/u1/fototeca/fotos/a', ancho: 4, alto: 3, leyenda: 'La previa' },
  { id: 'b', url: '/api/usuarios/u1/fototeca/fotos/b', ancho: 4, alto: 3, leyenda: null },
  { id: 'c', url: '/api/usuarios/u1/fototeca/fotos/c', ancho: 4, alto: 3, leyenda: 'Cierre' },
]

/** Padre mínimo: el índice vive afuera, como en la sección. */
function Contenedor({ inicial = 0, onCerrar, ...resto }) {
  const [indice, setIndice] = useState(inicial)
  return <VisorFotos fotos={fotos} indice={indice} onCambiar={setIndice} onCerrar={onCerrar} {...resto} />
}

beforeEach(() => {
  usePrefiereMenosMovimiento.mockReturnValue(false)
  useEntradaTactil.mockReturnValue(false)
})

describe('VisorFotos', () => {
  it('es un diálogo modal con la foto actual, su leyenda como texto y el contador anunciado', () => {
    render(<Contenedor onCerrar={() => {}} />)
    const dialogo = screen.getByRole('dialog', { name: 'Fotos' })
    expect(dialogo).toHaveAttribute('aria-modal', 'true')
    const img = screen.getByRole('img', { name: 'La previa' })
    expect(img).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/a')
    expect(screen.getByText('La previa')).toBeInTheDocument()
    const contador = screen.getByText('1 de 3')
    expect(contador).toHaveAttribute('aria-live', 'polite')
  })

  it('sin leyenda la imagen se describe como "Foto n de total"', async () => {
    render(<Contenedor inicial={1} onCerrar={() => {}} />)
    expect(screen.getByRole('img', { name: 'Foto 2 de 3' })).toBeInTheDocument()
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('los botones etiquetados avanzan y retroceden, y se deshabilitan en los extremos', async () => {
    render(<Contenedor onCerrar={() => {}} />)
    const anterior = screen.getByRole('button', { name: 'Foto anterior' })
    const siguiente = screen.getByRole('button', { name: 'Foto siguiente' })
    expect(anterior).toBeDisabled()
    await userEvent.click(siguiente)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
    await userEvent.click(siguiente)
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    expect(siguiente).toBeDisabled()
    await userEvent.click(anterior)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('las flechas del teclado navegan y no pasan de los bordes', async () => {
    render(<Contenedor onCerrar={() => {}} />)
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    await userEvent.keyboard('{ArrowLeft}')
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('Escape y el botón Cerrar cierran', async () => {
    const onCerrar = vi.fn()
    render(<Contenedor onCerrar={onCerrar} />)
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onCerrar).toHaveBeenCalledTimes(2)
  })

  it('al cerrar devuelve el foco a la miniatura que lo abrió', async () => {
    function Padre() {
      const [abierto, setAbierto] = useState(false)
      return (
        <>
          <button onClick={() => setAbierto(true)}>miniatura</button>
          {abierto && <VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={() => setAbierto(false)} />}
        </>
      )
    }
    render(<Padre />)
    const miniatura = screen.getByRole('button', { name: 'miniatura' })
    await userEvent.click(miniatura)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(miniatura).toHaveFocus()
  })

  it('deslizar a la izquierda avanza y a la derecha retrocede; un gesto corto o vertical no hace nada', () => {
    render(<Contenedor inicial={1} onCerrar={() => {}} />)
    const escenario = screen.getByTestId('visor-escenario')
    const deslizar = (dx, dy) => {
      fireEvent.touchStart(escenario, { touches: [{ clientX: 200, clientY: 200 }] })
      fireEvent.touchEnd(escenario, { changedTouches: [{ clientX: 200 + dx, clientY: 200 + dy }] })
    }
    deslizar(-90, 5)
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    deslizar(30, 0)
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    deslizar(60, 120)
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    deslizar(90, 0)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('con movimiento reducido no usa transición', () => {
    usePrefiereMenosMovimiento.mockReturnValue(true)
    render(<Contenedor onCerrar={() => {}} />)
    expect(screen.getByRole('dialog')).toHaveClass('perfil-visor--sin-movimiento')
  })

  it('se dibuja en un portal sobre el body (por encima del header y la barra inferior)', () => {
    const { container } = render(<Contenedor onCerrar={() => {}} />)
    const dialogo = screen.getByRole('dialog', { name: 'Fotos' })
    expect(container).not.toContainElement(dialogo)
    expect(dialogo.parentElement).toBe(document.body)
    expect(dialogo).toHaveClass('perfil-visor')
  })

  it('en móvil dentro de StrictMode no se cierra solo (el "atrás" del historial no se dispara al abrir)', async () => {
    useEsMovil.mockReturnValue(true)
    try {
      render(
        <StrictMode>
          <Contenedor onCerrar={() => {}} />
        </StrictMode>
      )
      await new Promise((r) => setTimeout(r, 80))
      expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    } finally {
      useEsMovil.mockReturnValue(false)
    }
  })

  it('en móvil el "atrás" del navegador cierra el visor', async () => {
    useEsMovil.mockReturnValue(true)
    const onCerrar = vi.fn()
    try {
      render(<Contenedor onCerrar={onCerrar} />)
      await new Promise((r) => setTimeout(r, 80))
      window.history.back()
      await waitFor(() => expect(onCerrar).toHaveBeenCalled())
    } finally {
      useEsMovil.mockReturnValue(false)
    }
  })
})

describe('VisorFotos (coverflow)', () => {
  const muchas = Array.from({ length: 10 }, (_, i) => ({ id: `f${i}`, url: `/api/usuarios/u1/fototeca/fotos/f${i}`, ancho: 4, alto: 3, leyenda: i === 4 ? 'Quinta' : null }))
  function Largo({ inicial = 4, titulo }) {
    const [indice, setIndice] = useState(inicial)
    return <VisorFotos fotos={muchas} indice={indice} onCambiar={setIndice} onCerrar={() => {}} titulo={titulo} />
  }
  const tarjetas = () => Array.from(document.querySelectorAll('.perfil-visor__tarjeta'))

  it('dibuja solo la activa y 2 vecinas por lado, cada una con su desfase', () => {
    render(<Largo />)
    expect(tarjetas().map((t) => t.getAttribute('data-desfase'))).toEqual(['-2', '-1', '0', '1', '2'])
    expect(document.querySelectorAll('.perfil-visor__tarjeta img')).toHaveLength(5)
  })

  it('solo la activa es una imagen con nombre; las vecinas son botones para ir a ellas', () => {
    render(<Largo />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(screen.getByRole('img', { name: 'Quinta' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a la foto 4 de 10' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a la foto 7 de 10' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ir a la foto 5 de 10' })).toBeNull()
  })

  it('hacer clic en una vecina la pasa al centro (también la de 2 lugares)', async () => {
    render(<Largo />)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a la foto 6 de 10' }))
    expect(screen.getByText('6 de 10')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ir a la foto 4 de 10' }))
    expect(screen.getByText('4 de 10')).toBeInTheDocument()
    expect(tarjetas().find((t) => t.getAttribute('data-desfase') === '0').querySelector('img')).toHaveAttribute('src', '/api/usuarios/u1/fototeca/fotos/f3')
  })

  it('muestra el título del álbum arriba si lo hay y el fondo difuso sigue a la foto activa', () => {
    const { rerender } = render(<Largo titulo="Verano" />)
    expect(screen.getByText('Verano', { selector: 'p' })).toBeInTheDocument()
    expect(document.querySelector('.perfil-visor__fondo')).toHaveStyle({ backgroundImage: 'url(/api/usuarios/u1/fototeca/fotos/f4)' })
    expect(document.querySelector('.perfil-visor__fondo')).toHaveAttribute('aria-hidden', 'true')
    rerender(<Largo titulo={null} />)
    expect(document.querySelector('.perfil-visor__titulo')).toBeNull()
  })

  it('en el primer y último lugar las flechas se deshabilitan y no hay vecinas inexistentes', () => {
    render(<Largo inicial={0} />)
    expect(screen.getByRole('button', { name: 'Foto anterior' })).toBeDisabled()
    expect(tarjetas()).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Foto siguiente' })).toBeEnabled()
  })
})

describe('VisorFotos (descripción)', () => {
  const dibujar = (props = {}, inicial = 0) => {
    const onLeyenda = vi.fn().mockResolvedValue(undefined)
    function Padre() {
      const [indice, setIndice] = useState(inicial)
      return <VisorFotos fotos={fotos} indice={indice} onCambiar={setIndice} onCerrar={vi.fn()} onLeyenda={onLeyenda} {...props} />
    }
    render(<Padre />)
    return { onLeyenda }
  }
  const LAPIZ = 'Cambiar la descripción de la foto'

  it('ajena: lee la descripción bajo la foto y no ofrece editar ni placeholder', () => {
    dibujar({ propia: false })
    expect(screen.getByText('La previa')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: LAPIZ })).toBeNull()
    fireEvent.keyDown(document, { key: 'ArrowRight' })
    expect(screen.queryByText('Agregar una descripción')).toBeNull()
  })

  it('propia: sin descripción ofrece "Agregar una descripción" y el lápiz', () => {
    dibujar({ propia: true }, 1)
    expect(screen.getByText('Agregar una descripción')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: LAPIZ })).toBeInTheDocument()
  })

  it('el lápiz abre un campo con la descripción actual (máx. 140) y Enter guarda recortado con el id de la foto', async () => {
    const { onLeyenda } = dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    const campo = screen.getByRole('textbox', { name: 'Descripción de la foto' })
    expect(campo).toHaveValue('La previa')
    expect(campo).toHaveAttribute('maxlength', '140')
    await userEvent.clear(campo)
    await userEvent.type(campo, '  Brindis {Enter}')
    await waitFor(() => expect(onLeyenda).toHaveBeenCalledWith('a', 'Brindis'))
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('Escape cancela sin cerrar el visor ni llamar al servidor, y las flechas no cambian de foto mientras escribe', async () => {
    const { onLeyenda } = dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox'), 'x{ArrowRight}')
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toBeInTheDocument()
    expect(onLeyenda).not.toHaveBeenCalled()
  })

  it('si el servidor falla muestra el error y sigue editando; sin cambios no llama', async () => {
    const onLeyenda = vi.fn().mockRejectedValue(new Error('No pudimos guardar'))
    dibujar({ propia: true, onLeyenda })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox'), 'x{Enter}')
    expect(await screen.findByText('No pudimos guardar')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
  })

  it('al guardar sin cambios cierra sin llamar', async () => {
    const { onLeyenda } = dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: LAPIZ }))
    await userEvent.type(screen.getByRole('textbox'), '{Enter}')
    expect(onLeyenda).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).toBeNull()
  })
})

describe('VisorFotos (autor y estilo)', () => {
  const autor = { nombre: 'Ana Pérez', username: 'ana', foto: '/api/usuarios/u1/foto-perfil', verificado: true }
  const dibujar = (props = {}, onCerrar = vi.fn()) => {
    render(
      <MemoryRouter>
        <VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={onCerrar} autor={autor} {...props} />
      </MemoryRouter>
    )
    return { onCerrar }
  }

  const activa = () => document.querySelector('.perfil-visor__tarjeta[data-desfase="0"]')

  it('el chip del autor esta sobre la foto activa (arriba a la derecha): avatar, nombre, @usuario y tick si esta verificado', () => {
    dibujar()
    const chip = screen.getByRole('link', { name: /Ana Pérez/ })
    expect(chip).toHaveAttribute('href', '/perfil/ana')
    expect(chip).toHaveTextContent('@ana')
    expect(chip.querySelector('img')).toHaveAttribute('src', '/api/usuarios/u1/foto-perfil')
    expect(chip.querySelector('svg.ui-tick')).not.toBeNull()
    expect(activa()).toContainElement(chip)
    expect(chip).toHaveClass('perfil-visor__autor')
    expect(document.querySelector('.perfil-visor__barra')).not.toContainElement(chip)
  })

  it('sin verificar no hay tick; el perfil propio enlaza a /perfil; sin autor no hay enlaces', () => {
    const { unmount } = render(
      <MemoryRouter>
        <VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={() => {}} autor={{ ...autor, verificado: false, propio: true }} />
      </MemoryRouter>
    )
    const chip = screen.getByRole('link', { name: /Ana Pérez/ })
    expect(chip.querySelector('svg.ui-tick')).toBeNull()
    expect(chip).toHaveAttribute('href', '/perfil')
    unmount()
    render(<VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={() => {}} />)
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('tocar el chip cierra el visor (y navega al perfil) y las vecinas no lo llevan', async () => {
    const { onCerrar } = dibujar({ indice: 1 })
    expect(screen.getAllByRole('link')).toHaveLength(1)
    await userEvent.click(screen.getByRole('link', { name: /Ana Pérez/ }))
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })

  it('la capsula lleva el avatar del autor a la izquierda y la descripcion, sin @usuario ni enlaces', () => {
    dibujar()
    const capsula = document.querySelector('.perfil-visor__pildora')
    expect(capsula).not.toBeNull()
    expect(capsula.firstElementChild).toHaveClass('perfil-visor__pildora-avatar')
    expect(capsula.querySelector('img')).toHaveAttribute('src', '/api/usuarios/u1/foto-perfil')
    expect(capsula.querySelector('a')).toBeNull()
    expect(capsula).toHaveTextContent('La previa')
    expect(capsula.textContent).not.toMatch(/@ana/)
  })

  it('la capsula vive en una fila bajo la tarjeta lista para sumar botones a su derecha (hoy no hay ninguno)', () => {
    dibujar()
    const fila = document.querySelector('.perfil-visor__debajo')
    expect(fila).toContainElement(document.querySelector('.perfil-visor__pildora'))
    expect(fila.children).toHaveLength(1)
    expect(fila.querySelectorAll('button')).toHaveLength(0)
  })

  it('sin autor la capsula es solo la descripcion', () => {
    cleanup()
    render(<VisorFotos fotos={fotos} indice={0} onCambiar={() => {}} onCerrar={() => {}} />)
    expect(document.querySelector('.perfil-visor__pildora-avatar')).toBeNull()
  })

  it('la capsula se pega a la tarjeta: va dentro del carrusel, despues de las tarjetas y fuera de la foto', () => {
    dibujar()
    const carrusel = document.querySelector('.perfil-visor__carrusel')
    const capsula = document.querySelector('.perfil-visor__pildora')
    expect(carrusel).toContainElement(capsula)
    expect(capsula.closest('.perfil-visor__tarjeta')).toBeNull()
    expect(carrusel.lastElementChild).toBe(capsula.closest('.perfil-visor__debajo'))
  })

  it('un tercero sin descripcion no ve capsula aunque haya autor', () => {
    cleanup()
    render(
      <MemoryRouter>
        <VisorFotos fotos={[{ ...fotos[1], leyenda: null }]} indice={0} onCambiar={() => {}} onCerrar={() => {}} autor={autor} />
      </MemoryRouter>
    )
    expect(document.querySelector('.perfil-visor__pildora')).toBeNull()
    // el chip sigue sobre la foto
    expect(screen.getByRole('link', { name: /Ana Pérez/ })).toBeInTheDocument()
  })

  it('la dueña sin descripcion ve "Agregar una descripción" apagado y el lapiz dentro de la capsula', () => {
    cleanup()
    render(
      <MemoryRouter>
        <VisorFotos fotos={[{ ...fotos[1], leyenda: null }]} indice={0} onCambiar={() => {}} onCerrar={() => {}} propia onLeyenda={vi.fn()} autor={{ ...autor, propio: true }} />
      </MemoryRouter>
    )
    const capsula = document.querySelector('.perfil-visor__pildora')
    expect(capsula).toHaveTextContent('Agregar una descripción')
    expect(screen.getByText('Agregar una descripción')).toHaveClass('perfil-visor__leyenda--vacia')
    expect(capsula.lastElementChild).toBe(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
  })

  it('en tactil los toques sobre la capsula no los traga la zona de navegacion', async () => {
    useEntradaTactil.mockReturnValue(true)
    dibujar({}, vi.fn())
    cleanup()
    function Padre() {
      const [i, setI] = useState(1)
      return (
        <MemoryRouter>
          <VisorFotos fotos={[{ ...fotos[0], leyenda: 'Primera' }, { ...fotos[1], leyenda: 'Segunda' }, fotos[2]]} indice={i} onCambiar={setI} onCerrar={() => {}} />
        </MemoryRouter>
      )
    }
    render(<Padre />)
    const el = screen.getByTestId('visor-escenario')
    el.getBoundingClientRect = () => ({ left: 0, right: 400, width: 400, top: 0, bottom: 600, height: 600, x: 0, y: 0 })
    fireEvent.click(screen.getByText('Segunda'), { clientX: 10, clientY: 300 })
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('cambiar de foto mantiene un solo enlace de perfil', async () => {
    dibujar()
    await userEvent.click(screen.getByRole('button', { name: 'Foto siguiente' }))
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('la cabecera conserva el cierre a la izquierda, el título y el contador en píldora', () => {
    dibujar({ titulo: 'Verano' })
    const barra = document.querySelector('.perfil-visor__barra')
    expect(barra.firstElementChild).toContainElement(screen.getByRole('button', { name: 'Cerrar' }))
    expect(barra).toContainElement(screen.getByText('Verano'))
    expect(screen.getByText('1 de 3')).toHaveClass('perfil-visor__contador')
    expect(barra.lastElementChild).toContainElement(screen.getByText('1 de 3').closest('.perfil-visor__datos'))
  })

  it('la cabecera muestra "de @usuario" del dueño, atenuado, entre el titulo y el contador', () => {
    dibujar({ titulo: 'Sexiyo' })
    const datos = document.querySelector('.perfil-visor__datos')
    const hijos = [...datos.children].map((h) => h.textContent)
    expect(hijos).toEqual(['Sexiyo', 'de @ana', '1 de 3'])
    expect(screen.getByText('de @ana')).toHaveClass('perfil-visor__duenio')
  })

  it('sin titulo igual dice de quien son; sin autor o sin usuario no hay texto', () => {
    dibujar()
    expect(screen.getByText('de @ana')).toBeInTheDocument()
  })

  it('el reflejo bajo la foto activa es decorativo y sigue a la foto', () => {
    dibujar({ indice: 2 })
    const reflejo = document.querySelector('.perfil-visor__reflejo')
    expect(reflejo).toHaveAttribute('aria-hidden', 'true')
    expect(reflejo).toHaveStyle({ backgroundImage: 'url(/api/usuarios/u1/fototeca/fotos/c)' })
  })
})

describe('VisorFotos (flechas y zonas de toque)', () => {
  /** Escenario de 400 px de ancho a partir de x = 0 (jsdom no calcula layout). */
  function escenario() {
    const el = screen.getByTestId('visor-escenario')
    el.getBoundingClientRect = () => ({ left: 0, right: 400, width: 400, top: 0, bottom: 600, height: 600, x: 0, y: 0 })
    return el
  }
  const tocar = (el, clientX) => fireEvent.click(el, { clientX, clientY: 300 })

  it('las flechas son solo un chevron: sin el boton circular de relieve', () => {
    render(<Contenedor onCerrar={() => {}} />)
    for (const nombre of ['Foto anterior', 'Foto siguiente']) {
      const boton = screen.getByRole('button', { name: nombre })
      expect(boton).toHaveClass('perfil-visor__flecha')
      expect(boton).not.toHaveClass('ui-circular')
      expect(boton.querySelector('svg')).not.toBeNull()
    }
  })

  it('en tactil, tocar el lado izquierdo retrocede y el derecho avanza (como historias)', () => {
    useEntradaTactil.mockReturnValue(true)
    render(<Contenedor inicial={1} onCerrar={() => {}} />)
    const el = escenario()
    tocar(el, 300)
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
    tocar(el, 40)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
    tocar(el, 100)
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
  })

  it('en tactil el centro no hace nada y los bordes no pasan de la primera ni la ultima', () => {
    useEntradaTactil.mockReturnValue(true)
    render(<Contenedor inicial={1} onCerrar={() => {}} />)
    const el = escenario()
    tocar(el, 200)
    tocar(el, 150)
    tocar(el, 250)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
    tocar(el, 390)
    tocar(el, 390)
    expect(screen.getByText('3 de 3')).toBeInTheDocument()
  })

  it('en tactil tocar una vecina avanza una sola vez (no suma la zona)', async () => {
    useEntradaTactil.mockReturnValue(true)
    render(<Contenedor onCerrar={() => {}} />)
    escenario()
    await userEvent.click(screen.getByRole('button', { name: 'Ir a la foto 2 de 3' }))
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('en puntero fino tocar el escenario no navega (solo las flechas, vecinas y teclado)', () => {
    render(<Contenedor inicial={1} onCerrar={() => {}} />)
    const el = escenario()
    tocar(el, 390)
    tocar(el, 10)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('en tactil el menu de la dueña no dispara las zonas', async () => {
    useEntradaTactil.mockReturnValue(true)
    const onEditarFoto = vi.fn()
    render(
      <MemoryRouter>
        <Contenedor inicial={1} onCerrar={() => {}} propia onEditarFoto={onEditarFoto} onEliminar={() => {}} />
      </MemoryRouter>
    )
    escenario()
    await userEvent.click(screen.getByRole('button', { name: 'Más opciones de la foto' }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar foto' }))
    expect(onEditarFoto).toHaveBeenCalledTimes(1)
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })
})

describe('VisorFotos (menu de la dueña)', () => {
  const dibujar = (props = {}) => {
    const manejadores = { onEditarFoto: vi.fn(), onEliminar: vi.fn(), onLeyenda: vi.fn().mockResolvedValue(undefined), onCerrar: vi.fn() }
    function Padre() {
      const [indice, setIndice] = useState(0)
      return <VisorFotos fotos={fotos} indice={indice} onCambiar={setIndice} {...manejadores} {...props} />
    }
    render(<Padre />)
    return manejadores
  }
  const BOTON = 'Más opciones de la foto'

  it('un tercero no ve el menu', () => {
    dibujar({ propia: false })
    expect(screen.queryByRole('button', { name: BOTON })).toBeNull()
  })

  it('la dueña lo ve en la foto activa, cerrado, y lo abre con tres opciones', async () => {
    dibujar({ propia: true })
    const boton = screen.getByRole('button', { name: BOTON })
    expect(boton).toHaveAttribute('aria-expanded', 'false')
    expect(boton.closest('.perfil-visor__tarjeta')).toHaveAttribute('data-desfase', '0')
    await userEvent.click(boton)
    expect(boton).toHaveAttribute('aria-expanded', 'true')
    const items = screen.getAllByRole('menuitem').map((i) => i.textContent)
    expect(items).toEqual(['Editar foto', 'Editar descripción', 'Eliminar'])
  })

  it('Editar foto y Eliminar llaman con la foto activa y cierran el menu', async () => {
    const { onEditarFoto, onEliminar } = dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: BOTON }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar foto' }))
    expect(onEditarFoto).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
    expect(screen.queryByRole('menu')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: BOTON }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Eliminar' }))
    expect(onEliminar).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
  })

  it('con onMover el menu suma "Mover a otro álbum" antes de Eliminar y llama con la foto activa', async () => {
    const onMover = vi.fn()
    dibujar({ propia: true, onMover })
    await userEvent.click(screen.getByRole('button', { name: BOTON }))
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Editar foto', 'Editar descripción', 'Mover a otro álbum', 'Eliminar'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Mover a otro álbum' }))
    expect(onMover).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
  })

  it('Editar descripcion abre el campo de siempre', async () => {
    dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: BOTON }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar descripción' }))
    expect(screen.getByLabelText('Descripción de la foto')).toHaveValue('La previa')
  })

  it('Escape cierra solo el menu (no el visor) y devuelve el foco al boton', async () => {
    const { onCerrar } = dibujar({ propia: true })
    const boton = screen.getByRole('button', { name: BOTON })
    await userEvent.click(boton)
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(onCerrar).not.toHaveBeenCalled()
    expect(boton).toHaveFocus()
  })

  it('un clic afuera lo cierra y las flechas del teclado recorren las opciones', async () => {
    dibujar({ propia: true })
    await userEvent.click(screen.getByRole('button', { name: BOTON }))
    expect(screen.getByRole('menuitem', { name: 'Editar foto' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Editar descripción' })).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(screen.getByRole('menuitem', { name: 'Eliminar' })).toHaveFocus()
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })

})

describe('VisorFotos (cabecera sin autor)', () => {
  it('sin autor no muestra "de @"', () => {
    render(<Contenedor onCerrar={() => {}} />)
    expect(screen.queryByText(/^de @/)).toBeNull()
  })

  it('al abrir enfoca el dialogo y no el boton Cerrar (sin anillo verde tras un clic)', () => {
    render(<Contenedor onCerrar={() => {}} />)
    expect(screen.getByRole('dialog', { name: 'Fotos' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Cerrar' })).not.toHaveFocus()
  })

  it('con teclado el primer Tab llega a Cerrar', async () => {
    render(<Contenedor onCerrar={() => {}} />)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus()
  })
})

describe('VisorFotos (descripcion en pildora)', () => {
  const dibujar = (props = {}, lista = fotos, inicial = 0) => {
    function Padre() {
      const [indice, setIndice] = useState(inicial)
      return <VisorFotos fotos={lista} indice={indice} onCambiar={setIndice} onCerrar={vi.fn()} onLeyenda={vi.fn().mockResolvedValue(undefined)} {...props} />
    }
    render(<Padre />)
  }
  const pildora = () => document.querySelector('.perfil-visor__pildora')

  it('la edicion ocurre dentro de la misma capsula: placeholder, avatar a la izquierda, guardar y cancelar adentro, sin caja ni anillo verde', async () => {
    const autor = { nombre: 'Ana Pérez', username: 'ana', foto: '/api/usuarios/u1/foto-perfil' }
    render(
      <MemoryRouter>
        <VisorFotos fotos={[{ ...fotos[0], leyenda: '' }]} indice={0} onCambiar={() => {}} onCerrar={vi.fn()} onLeyenda={vi.fn()} propia autor={autor} />
      </MemoryRouter>
    )
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
    const campo = screen.getByRole('textbox', { name: 'Descripción de la foto' })
    expect(campo).toHaveAttribute('placeholder', 'Agregá una descripción')
    expect(campo).not.toHaveClass('ui-campo')
    const capsula = campo.closest('.ui-pildora-campo--foto')
    expect(capsula).not.toBeNull()
    // la capsula de lectura se reemplaza por la editable: una sola en el lugar de la descripcion
    expect(document.querySelectorAll('.perfil-visor__pildora')).toHaveLength(0)
    expect(document.querySelectorAll('.ui-pildora-campo')).toHaveLength(1)
    expect(capsula.firstElementChild.querySelector('.perfil-visor__pildora-avatar')).not.toBeNull()
    expect(capsula).toContainElement(screen.getByRole('button', { name: 'Guardar descripción' }))
    expect(capsula).toContainElement(screen.getByRole('button', { name: 'Cancelar' }))
    expect(document.querySelector('form')).toBeNull()
    expect(document.querySelector('label.solo-lectores')).not.toBeNull()
  })

  it('el boton de guardar de la capsula guarda y el de cancelar descarta', async () => {
    const onLeyenda = vi.fn().mockResolvedValue(undefined)
    dibujar({ propia: true, onLeyenda })
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
    await userEvent.type(screen.getByRole('textbox'), ' nueva')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar descripción' }))
    expect(onLeyenda).toHaveBeenCalledWith('a', 'La previa nueva')
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('el contador solo aparece pasados 120 caracteres', async () => {
    dibujar({ propia: true }, [{ ...fotos[0], leyenda: 'x'.repeat(120) }])
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
    expect(screen.queryByText(/^\d+\/140$/)).toBeNull()
    await userEvent.type(screen.getByRole('textbox'), 'y')
    expect(screen.getByText('121/140')).toBeInTheDocument()
  })

  it('la descripcion va en una pildora debajo de la tarjeta, no dentro de la foto', () => {
    dibujar()
    expect(pildora()).not.toBeNull()
    expect(pildora()).toHaveTextContent('La previa')
    expect(pildora().closest('.perfil-visor__tarjeta')).toBeNull()
  })

  it('el texto completo queda en el tooltip y un toque la expande y la vuelve a plegar', async () => {
    dibujar({}, [{ ...fotos[0], leyenda: 'Una descripcion bastante larga que no entra en dos lineas de la pildora' }])
    const texto = screen.getByText(/Una descripcion bastante larga/)
    expect(texto).toHaveAttribute('title', 'Una descripcion bastante larga que no entra en dos lineas de la pildora')
    expect(pildora()).toHaveAttribute('data-abierta', 'false')
    await userEvent.click(texto)
    expect(pildora()).toHaveAttribute('data-abierta', 'true')
    await userEvent.click(texto)
    expect(pildora()).toHaveAttribute('data-abierta', 'false')
  })

  it('al cambiar de foto vuelve plegada', async () => {
    dibujar({}, [{ ...fotos[0], leyenda: 'Primera' }, { ...fotos[1], leyenda: 'Segunda' }])
    await userEvent.click(screen.getByText('Primera'))
    expect(pildora()).toHaveAttribute('data-abierta', 'true')
    fireEvent.keyDown(document, { key: 'ArrowRight' })
    expect(screen.getByText('Segunda')).toBeInTheDocument()
    expect(pildora()).toHaveAttribute('data-abierta', 'false')
  })

  it('la dueña ve el lapiz dentro de la pildora, a la derecha del texto', () => {
    dibujar({ propia: true })
    const lapiz = screen.getByRole('button', { name: 'Cambiar la descripción de la foto' })
    expect(pildora()).toContainElement(lapiz)
    expect(pildora().lastElementChild).toBe(lapiz)
  })

  it('la dueña sin descripcion ve una pildora con el texto apagado y el lapiz', () => {
    dibujar({ propia: true }, [{ ...fotos[1], leyenda: null }])
    expect(pildora()).toHaveTextContent('Agregar una descripción')
    expect(screen.getByText('Agregar una descripción')).toHaveClass('perfil-visor__leyenda--vacia')
    expect(pildora()).toContainElement(screen.getByRole('button', { name: 'Cambiar la descripción de la foto' }))
  })

  it('un tercero sin descripcion no ve ninguna pildora y con descripcion la ve sin lapiz', () => {
    dibujar({ propia: false }, [{ ...fotos[1], leyenda: null }])
    expect(pildora()).toBeNull()
  })

  it('un tercero con descripcion la lee sin lapiz', () => {
    dibujar({ propia: false })
    expect(pildora()).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Cambiar la descripción de la foto' })).toBeNull()
  })
})
