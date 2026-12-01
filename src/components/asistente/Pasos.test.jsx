import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { estadoInicial } from '../../utils/asistenteEvento'
import PasoDatos from './PasoDatos'
import PasoEntradas from './PasoEntradas'
import PasoRevision from './PasoRevision'
import PasoFotos from './PasoFotos'
import SelectorGeneros from './SelectorGeneros'

const AHORA = new Date(2026, 10, 20, 12, 0)
const lugar = { id: 'l1', nombre: 'Brader', tipo: 'BAR', direccion: 'Calle 123', ubicacionVerificada: false, generos: [] }
const base = { ...estadoInicial({ lugar }), titulo: 'Noche house', fecha: '2026-12-20', hora: '23:00', fotos: [{ nombre: 'a.webp', estado: 'lista' }] }
const tipoBase = { id: 't', nombre: 'General', precio: '3000', cupo: '', maximoPorCompra: '', descripcion: '', ventaDesde: '', ventaHasta: '' }

describe('SelectorGeneros', () => {
  it('agrupa lo sugerido para un bar, con el contador y "Música mixta"', () => {
    render(<SelectorGeneros tipoLugar="BAR" valor={[]} onCambio={() => {}} />)
    expect(screen.getByRole('group', { name: 'Estilo' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Música' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Música mixta' })).toBeInTheDocument()
    expect(screen.getByText('0 de 5')).toBeInTheDocument()
  })

  it('elegir y desmarcar mantiene el orden y avisa el nuevo valor', async () => {
    const onCambio = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(<SelectorGeneros tipoLugar="BAR" valor={['cocteleria']} onCambio={onCambio} />)
    await user.click(screen.getByRole('button', { name: 'House' }))
    expect(onCambio).toHaveBeenLastCalledWith(['cocteleria', 'house'])
    rerender(<SelectorGeneros tipoLugar="BAR" valor={['cocteleria', 'house']} onCambio={onCambio} />)
    await user.click(screen.getByRole('button', { name: 'Coctelería' }))
    expect(onCambio).toHaveBeenLastCalledWith(['house'])
  })

  it('con cinco elegidos el resto queda deshabilitado y dice "5 de 5"', () => {
    render(<SelectorGeneros tipoLugar="BAR" valor={['cocteleria', 'house', 'techno', 'rock', 'pop']} onCambio={() => {}} />)
    expect(screen.getByText('5 de 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jazz' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'House' })).toBeEnabled()
  })

  it('un teatro no sugiere nada pero "Ver todos" ofrece el catálogo entero', async () => {
    const user = userEvent.setup()
    render(<SelectorGeneros tipoLugar="TEATRO" valor={[]} onCambio={() => {}} />)
    expect(screen.queryByRole('group', { name: 'Música' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Ver todos los géneros' }))
    expect(screen.getByRole('button', { name: 'Cumbia' })).toBeInTheDocument()
  })

  it('un género viejo ya elegido se sigue viendo', () => {
    render(<SelectorGeneros tipoLugar="BAR" valor={['polka-espacial']} onCambio={() => {}} />)
    expect(screen.getByRole('button', { name: 'Polka-espacial' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('PasoDatos', () => {
  const props = { estado: base, errores: {}, lugar, lugaresVerificados: [lugar], cambiar: vi.fn(), alElegirLugar: vi.fn() }

  it('muestra la dirección del lugar como dato pendiente, sin campo de enlace ni selector con un solo lugar', () => {
    render(<PasoDatos {...props} />)
    expect(screen.getByText('Calle 123')).toBeInTheDocument()
    expect(screen.getByText('Pendiente de verificación')).toBeInTheDocument()
    expect(screen.queryByLabelText(/enlace|link/i)).toBeNull()
    expect(screen.queryByLabelText('Lugar')).toBeNull()
  })

  it('con el lugar verificado muestra "Verificada"', () => {
    render(<PasoDatos {...props} lugar={{ ...lugar, ubicacionVerificada: true, direccionNormalizada: 'Av. San Martín 1' }} />)
    expect(screen.getByText('Verificada')).toBeInTheDocument()
    expect(screen.getByText('Av. San Martín 1')).toBeInTheDocument()
  })

  it('con más de un lugar verificado aparece el selector', () => {
    render(<PasoDatos {...props} lugaresVerificados={[lugar, { ...lugar, id: 'l2', nombre: 'Otro' }]} />)
    expect(screen.getByLabelText('Lugar')).toBeInTheDocument()
  })

  it('"Otra ubicación" despliega dirección y localidad', async () => {
    const cambiar = vi.fn()
    const user = userEvent.setup()
    const { rerender } = render(<PasoDatos {...props} cambiar={cambiar} />)
    await user.click(screen.getByRole('switch', { name: 'Otra ubicación' }))
    expect(cambiar).toHaveBeenCalledWith({ ubicacionPropia: true })
    rerender(<PasoDatos {...props} estado={{ ...base, ubicacionPropia: true }} errores={{ direccion: 'Escribí la dirección del evento' }} cambiar={cambiar} />)
    expect(screen.getByLabelText('Dirección del evento')).toBeInTheDocument()
    expect(screen.getByText('Escribí la dirección del evento')).toBeInTheDocument()
    expect(screen.queryByText('Calle 123')).toBeNull()
  })
})

describe('PasoEntradas', () => {
  it('gratis no muestra tipos; pasar a "Con entrada" crea el primero', async () => {
    const cambiar = vi.fn()
    const user = userEvent.setup()
    render(<PasoEntradas estado={base} errores={{}} cambiar={cambiar} />)
    expect(screen.queryByText('Entrada 1')).toBeNull()
    await user.click(screen.getByRole('tab', { name: 'Con entrada' }))
    expect(cambiar).toHaveBeenCalledWith(expect.objectContaining({ cobraEntrada: true, tipos: [expect.objectContaining({ nombre: '' })] }))
  })

  it('"Agregar preventa" crea un tipo con la venta terminando 7 días antes', async () => {
    const cambiar = vi.fn()
    const user = userEvent.setup()
    render(<PasoEntradas estado={{ ...base, cobraEntrada: true, tipos: [tipoBase] }} errores={{}} cambiar={cambiar} />)
    await user.click(screen.getByRole('button', { name: 'Agregar preventa' }))
    const { tipos } = cambiar.mock.calls[0][0]
    expect(tipos).toHaveLength(2)
    expect(tipos[1]).toMatchObject({ nombre: 'Preventa', ventaHasta: '2026-12-13T23:00' })
  })

  it('muestra el error de cada campo del tipo y no deja pasar de diez tipos', () => {
    const tipos = Array.from({ length: 10 }, (_, i) => ({ ...tipoBase, id: `t${i}`, nombre: `T${i}` }))
    render(<PasoEntradas estado={{ ...base, cobraEntrada: true, tipos }} errores={{ 'tipos.0.precio': 'El precio tiene que ser mayor a 0' }} cambiar={vi.fn()} />)
    expect(screen.getByText('El precio tiene que ser mayor a 0')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar tipo de entrada' })).toBeDisabled()
    expect(screen.getByText('Llegaste al máximo de 10 tipos de entrada')).toBeInTheDocument()
  })

  it('edad, accesibilidad, contacto y colaboradores van en "Más opciones"', () => {
    render(<PasoEntradas estado={base} errores={{}} cambiar={vi.fn()} />)
    const mas = screen.getByText('Más opciones').closest('details')
    expect(mas).toContainElement(screen.getByLabelText('Contacto público'))
    expect(mas).toContainElement(screen.getByRole('switch', { name: 'Verificar edad' }))
  })
})

describe('PasoRevision', () => {
  const renderRevision = (estado, alIrAPaso = vi.fn()) =>
    render(
      <MemoryRouter>
        <PasoRevision estado={estado} lugar={lugar} eventoId="b1" ahora={AHORA} alIrAPaso={alIrAPaso} />
      </MemoryRouter>
    )

  it('la tarjeta usa el estado local: título y precio mínimo', () => {
    renderRevision({ ...base, cobraEntrada: true, tipos: [tipoBase] })
    expect(screen.getAllByText('Noche house').length).toBeGreaterThan(0)
    expect(screen.getByText('Está todo listo para publicar.')).toBeInTheDocument()
    expect(screen.getAllByText(/3\.000/).length).toBeGreaterThan(0)
  })

  it('lista los faltantes y cada uno lleva a su paso', async () => {
    const alIrAPaso = vi.fn()
    const user = userEvent.setup()
    renderRevision({ ...base, fecha: '' }, alIrAPaso)
    await user.click(screen.getByRole('button', { name: /Fecha y hora \(ir al paso 2\)/ }))
    expect(alIrAPaso).toHaveBeenCalledWith(2)
    expect(screen.queryByText('Está todo listo para publicar.')).toBeNull()
  })
})

describe('PasoFotos', () => {
  const fotos = [{ nombre: 'a.webp', estado: 'lista' }, { nombre: 'b.webp', estado: 'lista' }, { nombre: 'c.webp', estado: 'lista' }]
  const manejadores = () => ({ alAgregar: vi.fn(), alQuitar: vi.fn(), alOrdenar: vi.fn(), alReintentar: vi.fn() })

  it('sin fotos invita a empezar y con fotos marca la primera como portada', () => {
    const { rerender } = render(<PasoFotos fotos={[]} {...manejadores()} />)
    expect(screen.getByText('Empezá por las fotos')).toBeInTheDocument()
    rerender(<PasoFotos fotos={fotos} {...manejadores()} />)
    expect(screen.getAllByText('Portada').length).toBeGreaterThan(0)
    expect(screen.getByText('La primera foto es la portada')).toBeInTheDocument()
  })

  it('"Subir" sobre la foto 3 la sube una posición y anuncia el lugar', async () => {
    const m = manejadores()
    const user = userEvent.setup()
    render(<PasoFotos fotos={fotos} {...m} />)
    await user.click(screen.getByRole('button', { name: 'Subir la foto 3' }))
    expect(m.alOrdenar).toHaveBeenLastCalledWith(['a.webp', 'c.webp', 'b.webp'])
    expect(screen.getByRole('status')).toHaveTextContent('Foto movida a la posición 2 de 3')
    expect(screen.getByRole('button', { name: 'Subir la foto 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar la foto 3' })).toBeDisabled()
  })

  it('con diez fotos no deja agregar más y lo dice', () => {
    const diez = Array.from({ length: 10 }, (_, i) => ({ nombre: `f${i}.webp`, estado: 'lista' }))
    render(<PasoFotos fotos={diez} {...manejadores()} />)
    expect(screen.getByRole('button', { name: 'Agregar más fotos' })).toBeDisabled()
    expect(screen.getByText('Llegaste al máximo de 10 fotos')).toBeInTheDocument()
  })

  it('una foto que falló ofrece reintentar y una que sube muestra su progreso', async () => {
    const m = manejadores()
    const user = userEvent.setup()
    render(
      <PasoFotos
        fotos={[{ id: 'x', nombre: '', estado: 'error', error: 'No pudimos subir la foto.' }, { id: 'y', nombre: '', estado: 'subiendo', progreso: 0.5 }]}
        {...m}
      />
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(m.alReintentar).toHaveBeenCalledWith('x')
  })

  it('el error del paso se muestra', () => {
    render(<PasoFotos fotos={[]} error="Agregá al menos una foto para la portada" {...manejadores()} />)
    expect(screen.getByText('Agregá al menos una foto para la portada')).toBeInTheDocument()
  })
})
