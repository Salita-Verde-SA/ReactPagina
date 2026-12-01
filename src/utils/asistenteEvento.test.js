import { describe, expect, it } from 'vitest'
import {
  MAX_FOTOS,
  PASOS,
  PASO_DATOS,
  PASO_ENTRADAS,
  PASO_FOTOS,
  PASO_REVISION,
  cuerpoBorrador,
  entradasTotales,
  erroresPaso,
  estadoDesdeEvento,
  estadoInicial,
  eventoParaVistaPrevia,
  faltantes,
  fechaLocal,
  nombresDeFotos,
  pasoDeCampo,
  pasoValido,
  precioMinimoLocal,
  primerPasoIncompleto,
  restarDias,
  tipoEntradaNuevo,
  tipoPreventa,
} from './asistenteEvento'

// "Hoy" fijo: no depende del reloj del equipo.
const AHORA = new Date(2026, 10, 20, 12, 0)

const lugar = { id: 'l1', nombre: 'Brader', tipo: 'BAR', generos: ['cocteleria', 'house'], direccion: 'Calle 123', ubicacionVerificada: true }
const foto = (nombre, estado = 'lista') => ({ nombre, estado })

/** Un evento completo y válido (gratis). */
function completo(extra = {}) {
  return {
    ...estadoInicial({ lugar }),
    titulo: 'Noche de house',
    descripcion: 'Una noche larga',
    fecha: '2026-12-20',
    hora: '23:00',
    fotos: [foto('a.webp'), foto('b.webp')],
    ...extra,
  }
}

const tipo = (extra = {}) => ({ ...tipoEntradaNuevo('t'), nombre: 'General', precio: '3000', ...extra })

describe('pasos', () => {
  it('son cuatro, en este orden', () => {
    expect(PASOS.map((p) => p.etiqueta)).toEqual(['Fotos', 'Datos', 'Entradas y precios', 'Revisión'])
    expect([PASO_FOTOS, PASO_DATOS, PASO_ENTRADAS, PASO_REVISION]).toEqual([1, 2, 3, 4])
  })
})

describe('estado inicial', () => {
  it('hereda los géneros del lugar sin compartir la lista', () => {
    const estado = estadoInicial({ lugar })
    expect(estado.lugarId).toBe('l1')
    expect(estado.generos).toEqual(['cocteleria', 'house'])
    estado.generos.push('rock')
    expect(lugar.generos).toEqual(['cocteleria', 'house'])
  })

  it('sin lugar o sin géneros arranca vacío y gratis', () => {
    expect(estadoInicial().generos).toEqual([])
    expect(estadoInicial({ lugar: { id: 'x' } }).generos).toEqual([])
    expect(estadoInicial().cobraEntrada).toBe(false)
  })
})

describe('paso 1: fotos', () => {
  it('sin fotos no es válido y dice que falta la portada', () => {
    expect(erroresPaso(PASO_FOTOS, estadoInicial({ lugar }))).toEqual({ fotos: 'Agregá al menos una foto para la portada' })
  })

  it('con una foto lista es válido', () => {
    expect(pasoValido(PASO_FOTOS, completo({ fotos: [foto('a.webp')] }))).toBe(true)
  })

  it('una foto subiendo o con error bloquea el avance', () => {
    expect(erroresPaso(PASO_FOTOS, completo({ fotos: [foto('a.webp'), foto('b', 'subiendo')] })).fotos).toMatch(/terminen de subir/)
    expect(erroresPaso(PASO_FOTOS, completo({ fotos: [foto('a.webp'), foto('b', 'error')] })).fotos).toMatch(/no se subieron/)
  })

  it('el tope de fotos es el del servidor', () => {
    expect(MAX_FOTOS).toBe(10)
  })
})

describe('paso 2: datos', () => {
  it('pide lugar, título, fecha y hora', () => {
    const errores = erroresPaso(PASO_DATOS, estadoInicial(), AHORA)
    expect(Object.keys(errores).sort()).toEqual(['fecha', 'hora', 'lugarId', 'titulo'])
  })

  it('un bar sin géneros es válido (el género no es obligatorio)', () => {
    expect(pasoValido(PASO_DATOS, completo({ generos: [] }), AHORA)).toBe(true)
  })

  it('un título en blanco no vale', () => {
    expect(erroresPaso(PASO_DATOS, completo({ titulo: '   ' }), AHORA).titulo).toBe('Poné un título')
  })

  it('la fecha de ayer no vale y la de hoy sí', () => {
    expect(erroresPaso(PASO_DATOS, completo({ fecha: '2026-11-19' }), AHORA).fecha).toMatch(/anterior a hoy/)
    expect(pasoValido(PASO_DATOS, completo({ fecha: '2026-11-20' }), AHORA)).toBe(true)
  })

  it('sin "ahora" no valida contra el calendario (solo que haya fecha)', () => {
    expect(pasoValido(PASO_DATOS, completo({ fecha: '2020-01-01' }))).toBe(true)
  })

  it('otra ubicación exige dirección y no más de cinco géneros', () => {
    expect(erroresPaso(PASO_DATOS, completo({ ubicacionPropia: true, direccion: '  ' }), AHORA).direccion).toMatch(/dirección/)
    expect(pasoValido(PASO_DATOS, completo({ ubicacionPropia: true, direccion: 'Parque Central' }), AHORA)).toBe(true)
    expect(erroresPaso(PASO_DATOS, completo({ generos: ['a', 'b', 'c', 'd', 'e', 'f'] }), AHORA).generos).toBeTruthy()
  })
})

describe('paso 3: entradas', () => {
  it('gratis es válido sin tipos, con o sin cupo; un cupo en cero no vale', () => {
    expect(pasoValido(PASO_ENTRADAS, completo())).toBe(true)
    expect(pasoValido(PASO_ENTRADAS, completo({ cupoTotal: '200' }))).toBe(true)
    expect(erroresPaso(PASO_ENTRADAS, completo({ cupoTotal: '0' })).cupoTotal).toBeTruthy()
  })

  it('con entrada hace falta al menos un tipo y como máximo diez', () => {
    expect(erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true })).tipos).toMatch(/al menos un tipo/)
    const once = Array.from({ length: 11 }, (_, i) => tipo({ id: `t${i}`, nombre: `Tipo ${i}` }))
    expect(erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: once })).tipos).toMatch(/Hasta 10/)
    expect(pasoValido(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: once.slice(0, 10) }))).toBe(true)
  })

  it('cada tipo pide nombre y un precio mayor a 0', () => {
    const e = erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tipo({ nombre: ' ', precio: '0' })] }))
    expect(e['tipos.0.nombre']).toBe('Poné un nombre')
    expect(e['tipos.0.precio']).toMatch(/mayor a 0/)
    expect(erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tipo({ precio: '' })] }))['tipos.0.precio']).toBeTruthy()
    expect(pasoValido(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tipo({ precio: '0.5' })] }))).toBe(true)
  })

  it('los nombres no se repiten ni distinguiendo mayúsculas', () => {
    const e = erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tipo({ id: 'a' }), tipo({ id: 'b', nombre: 'general' })] }))
    expect(e['tipos.1.nombre']).toMatch(/Ya hay/)
    expect(e['tipos.0.nombre']).toBeUndefined()
  })

  it('cupo, máximo por compra y descripción tienen sus límites', () => {
    const e = erroresPaso(
      PASO_ENTRADAS,
      completo({ cobraEntrada: true, tipos: [tipo({ cupo: '0', maximoPorCompra: '21', descripcion: 'x'.repeat(121) })] })
    )
    expect(Object.keys(e).sort()).toEqual(['tipos.0.cupo', 'tipos.0.descripcion', 'tipos.0.maximoPorCompra'])
    expect(pasoValido(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tipo({ cupo: '50', maximoPorCompra: '20', descripcion: 'x'.repeat(120) })] }))).toBe(true)
  })

  it('la ventana de venta tiene que empezar antes de terminar y terminar antes del evento', () => {
    const ok = tipo({ ventaDesde: '2026-11-25T10:00', ventaHasta: '2026-12-13T23:00' })
    expect(pasoValido(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [ok] }))).toBe(true)
    const invertida = tipo({ ventaDesde: '2026-12-13T23:00', ventaHasta: '2026-11-25T10:00' })
    expect(erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [invertida] }))['tipos.0.ventaHasta']).toMatch(/después de empezar/)
    const tarde = tipo({ ventaHasta: '2026-12-21T00:00' })
    expect(erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tarde] }))['tipos.0.ventaHasta']).toMatch(/después del evento/)
    expect(pasoValido(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [tipo({ ventaHasta: '2026-12-20T23:00' })] }))).toBe(true)
    const desdeTarde = tipo({ ventaDesde: '2026-12-21T00:00' })
    expect(erroresPaso(PASO_ENTRADAS, completo({ cobraEntrada: true, tipos: [desdeTarde] }))['tipos.0.ventaDesde']).toBeTruthy()
  })

  it('la edad mínima es obligatoria solo si se verifica la edad', () => {
    expect(erroresPaso(PASO_ENTRADAS, completo({ verificacionEdad: true })).edadMinima).toBeTruthy()
    expect(pasoValido(PASO_ENTRADAS, completo({ verificacionEdad: true, edadMinima: '18' }))).toBe(true)
  })
})

describe('preventa', () => {
  it('termina siete días antes del evento', () => {
    const t = tipoPreventa('p', completo({ fecha: '2026-12-20', hora: '22:00' }))
    expect(t.nombre).toBe('Preventa')
    expect(t.ventaHasta).toBe('2026-12-13T22:00')
  })

  it('cruza el cambio de mes y de año', () => {
    expect(restarDias('2027-01-03T20:30', 7)).toBe('2026-12-27T20:30')
    expect(restarDias('2026-03-02', 7)).toBe('2026-02-23T00:00')
    expect(restarDias('2024-03-05T10:00', 7)).toBe('2024-02-27T10:00')
  })

  it('sin fecha todavía no pone tope; una fecha inválida da vacío', () => {
    expect(tipoPreventa('p', estadoInicial()).ventaHasta).toBe('')
    expect(restarDias('no es una fecha', 7)).toBe('')
    expect(restarDias(null, 7)).toBe('')
  })
})

describe('paso 4 y faltantes', () => {
  it('la revisión es válida solo si lo son los tres pasos', () => {
    expect(pasoValido(PASO_REVISION, completo(), AHORA)).toBe(true)
    expect(pasoValido(PASO_REVISION, completo({ fotos: [] }), AHORA)).toBe(false)
    expect(pasoValido(PASO_REVISION, completo({ cobraEntrada: true }), AHORA)).toBe(false)
  })

  it('lista los faltantes con su paso y sin repetir etiqueta', () => {
    const lista = faltantes(completo({ fotos: [], fecha: '', hora: '', cobraEntrada: true, tipos: [tipo({ precio: '' }), tipo({ id: 'b', nombre: 'VIP', precio: '' })] }), AHORA)
    expect(lista.map((f) => f.etiqueta)).toEqual(['Fotos', 'Fecha y hora', 'Tipos de entrada'])
    expect(lista.map((f) => f.paso)).toEqual([1, 2, 3])
  })

  it('una fecha pendiente enlaza al paso 2', () => {
    expect(faltantes(completo({ fecha: '' }), AHORA)).toEqual([{ campo: 'fecha', paso: 2, etiqueta: 'Fecha y hora' }])
  })

  it('un evento completo no tiene faltantes', () => {
    expect(faltantes(completo(), AHORA)).toEqual([])
  })

  it('pasoDeCampo ubica cada campo (también los del servidor)', () => {
    expect(pasoDeCampo('imagenes')).toBe(1)
    expect(pasoDeCampo('fotos')).toBe(1)
    expect(pasoDeCampo('titulo')).toBe(2)
    expect(pasoDeCampo('ubicacion')).toBe(2)
    expect(pasoDeCampo('tiposEntrada[0].precio')).toBe(3)
    expect(pasoDeCampo('tipos.1.nombre')).toBe(3)
    expect(pasoDeCampo('edadMinima')).toBe(3)
  })

  it('primerPasoIncompleto lleva al primer paso con problemas o a la revisión', () => {
    expect(primerPasoIncompleto(estadoInicial({ lugar }), AHORA)).toBe(1)
    expect(primerPasoIncompleto(completo({ titulo: '' }), AHORA)).toBe(2)
    expect(primerPasoIncompleto(completo({ cobraEntrada: true }), AHORA)).toBe(3)
    expect(primerPasoIncompleto(completo(), AHORA)).toBe(4)
  })
})

describe('cuerpo del borrador', () => {
  it('un evento gratis va sin tipos, con fecha ISO y los géneros como lista', () => {
    const cuerpo = cuerpoBorrador(completo({ generos: ['cocteleria', 'house', 'mixto'], cupoTotal: '150' }))
    expect(cuerpo).toMatchObject({
      titulo: 'Noche de house',
      contenido: 'Una noche larga',
      lugarId: 'l1',
      generos: ['cocteleria', 'house', 'mixto'],
      fechaEvento: '2026-12-20T23:00:00',
      horaEvento: '23:00',
      cobraEntrada: false,
      tiposEntrada: [],
      entradasTotales: 150,
      ubicacionPropia: false,
      ubicacion: null,
    })
    expect(cuerpo).not.toHaveProperty('genero')
    expect(cuerpo).not.toHaveProperty('linkUbicacion')
    expect(cuerpo).not.toHaveProperty('imagenes')
    expect(cuerpo).not.toHaveProperty('fotos')
  })

  it('con entrada manda los tipos con precio numérico y ventanas con segundos', () => {
    const cuerpo = cuerpoBorrador(
      completo({
        cobraEntrada: true,
        tipos: [tipo({ cupo: '50', maximoPorCompra: '4', descripcion: ' incluye trago ', ventaDesde: '2026-11-25T10:00', ventaHasta: '2026-12-13T23:00' })],
      })
    )
    expect(cuerpo.tiposEntrada).toEqual([
      { nombre: 'General', precio: 3000, cupo: 50, maximoPorCompra: 4, descripcion: 'incluye trago', ventaDesde: '2026-11-25T10:00:00', ventaHasta: '2026-12-13T23:00:00' },
    ])
    expect(cuerpo.entradasTotales).toBe(50)
  })

  it('un campo incompleto va como null para que el borrador no lo toque', () => {
    const cuerpo = cuerpoBorrador(estadoInicial())
    expect(cuerpo.fechaEvento).toBeNull()
    expect(cuerpo.lugarId).toBeNull()
    expect(cuerpo.horaEvento).toBeNull()
    expect(cuerpo.edadMinima).toBeNull()
    expect(cuerpo.capacidadMaximaHabilitada).toBeNull()
  })

  it('otra ubicación manda ubicacionPropia y la dirección; nunca un enlace', () => {
    const cuerpo = cuerpoBorrador(completo({ ubicacionPropia: true, direccion: ' Parque Central ', localidad: 'CAPITAL' }))
    expect(cuerpo.ubicacionPropia).toBe(true)
    expect(cuerpo.ubicacion).toEqual({ direccion: 'Parque Central', localidad: 'CAPITAL', latitud: null, longitud: null })
  })

  it('los extras de pago solo viajan si se cobra', () => {
    expect(cuerpoBorrador(completo({ aceptaMercadoPago: true, generaQrUnico: true })).aceptaMercadoPago).toBe(false)
    const conPago = cuerpoBorrador(completo({ cobraEntrada: true, tipos: [tipo()], aceptaMercadoPago: true, generaQrUnico: true }))
    expect(conPago).toMatchObject({ aceptaMercadoPago: true, generaQrUnico: true })
  })

  it('colaboradores y edad solo viajan si están activados', () => {
    const sin = cuerpoBorrador(completo({ colaboradoresTexto: 'DJ X', edadMinima: '18' }))
    expect(sin.colaboradoresTexto).toBe('')
    expect(sin.edadMinima).toBeNull()
    const con = cuerpoBorrador(completo({ tieneColaboradores: true, colaboradoresTexto: ' DJ X ', verificacionEdad: true, edadMinima: '18' }))
    expect(con).toMatchObject({ colaboradoresTexto: 'DJ X', edadMinima: 18 })
  })

  it('el cupo total sale de la suma de los cupos por tipo y, si no, del escrito', () => {
    expect(entradasTotales(completo({ cobraEntrada: true, tipos: [tipo({ cupo: '30' }), tipo({ id: 'b', nombre: 'VIP', cupo: '20' })], cupoTotal: '999' }))).toBe(50)
    expect(entradasTotales(completo({ cobraEntrada: true, tipos: [tipo()], cupoTotal: '400' }))).toBe(400)
    expect(entradasTotales(completo())).toBe(0)
  })
})

describe('ida y vuelta estado <-> API', () => {
  const sinIdsNiFotos = (estado) => ({ ...estado, fotos: undefined, tipos: estado.tipos.map((t) => ({ ...t, id: undefined })) })

  it('estadoDesdeEvento(cuerpoBorrador(estado)) equivale al estado (sin las fotos, que viven aparte)', () => {
    const original = completo({
      generos: ['cocteleria', 'house'],
      cobraEntrada: true,
      tipos: [
        tipo({ id: 'tipo-0', cupo: '50', maximoPorCompra: '4', descripcion: 'incluye trago', ventaDesde: '2026-11-25T10:00', ventaHasta: '2026-12-13T23:00' }),
        tipo({ id: 'tipo-1', nombre: 'VIP', precio: '8000.5', cupo: '20' }),
      ],
      verificacionEdad: true,
      edadMinima: '18',
      esAccesible: true,
      contactoPublico: 'hola@bar.com',
      tieneColaboradores: true,
      colaboradoresTexto: 'DJ X',
      capacidad: '300',
      aceptaMercadoPago: true,
      generaQrUnico: true,
      ubicacionPropia: true,
      direccion: 'Parque Central',
      localidad: 'CAPITAL',
    })
    const vuelta = estadoDesdeEvento(cuerpoBorrador(original))
    expect(sinIdsNiFotos(vuelta)).toEqual(sinIdsNiFotos({ ...original, fotos: [] }))
  })

  it('también para un evento gratis con cupo y sin ubicación propia', () => {
    const original = completo({ cupoTotal: '120', generos: [] })
    expect(sinIdsNiFotos(estadoDesdeEvento(cuerpoBorrador(original)))).toEqual(sinIdsNiFotos({ ...original, fotos: [] }))
  })

  it('lee un evento de la API: fotos en orden, géneros viejos y ubicación derivada', () => {
    const estado = estadoDesdeEvento({
      id: 'abc',
      titulo: 'Techno Fest',
      lugarId: 'l1',
      genero: 'techno',
      fechaEvento: '2026-12-05T22:00:00',
      horaEvento: '23:30',
      imagenes: ['x.webp', 'y.webp', 'z.webp'],
      imagenPortada: 'x.webp',
      cobraEntrada: true,
      tiposEntrada: [{ nombre: 'General', precio: 3000, cupo: 100 }, { nombre: 'VIP', precio: 6000, cupo: null }],
      entradasTotales: 100,
      ubicacion: { direccion: 'Calle 123', propia: false, verificada: true },
    })
    expect(estado.fotos).toEqual([foto('x.webp'), foto('y.webp'), foto('z.webp')])
    expect(estado.generos).toEqual(['techno'])
    expect(estado.fecha).toBe('2026-12-05')
    expect(estado.hora).toBe('23:30')
    expect(estado.tipos.map((t) => t.nombre)).toEqual(['General', 'VIP'])
    expect(estado.tipos[1].cupo).toBe('')
    expect(estado.ubicacionPropia).toBe(false)
    expect(estado.direccion).toBe('')
    expect(estado.cupoTotal).toBe('') // salió de la suma de cupos
  })

  it('sin hora explícita la toma de la fecha; con ubicación propia conserva la dirección', () => {
    const estado = estadoDesdeEvento({ fechaEvento: '2026-12-05T22:15:00', ubicacion: { direccion: 'Parque', localidad: 'MAIPU', propia: true } })
    expect(estado.hora).toBe('22:15')
    expect(estado).toMatchObject({ ubicacionPropia: true, direccion: 'Parque', localidad: 'MAIPU' })
  })

  it('tolera null y datos viejos sin imagenes (la portada sola es una foto)', () => {
    expect(estadoDesdeEvento(null).titulo).toBe('')
    expect(estadoDesdeEvento({ imagenPortada: 'solo.jpg' }).fotos).toEqual([foto('solo.jpg')])
    expect(nombresDeFotos({ imagenPortada: '/img/x.jpg' })).toEqual([])
    expect(nombresDeFotos({ imagenes: ['a', '', null, 'b'] })).toEqual(['a', 'b'])
  })
})

describe('vista previa', () => {
  it('arma el evento con la primera foto como portada y el precio mínimo local', () => {
    const estado = completo({ cobraEntrada: true, tipos: [tipo({ precio: '5000' }), tipo({ id: 'b', nombre: 'VIP', precio: '3000' })] })
    const e = eventoParaVistaPrevia(estado, { id: 'b1', lugar, ahora: AHORA })
    expect(e).toMatchObject({
      id: 'b1',
      titulo: 'Noche de house',
      lugarNombre: 'Brader',
      tipoLugar: 'BAR',
      imagenPortada: 'a.webp',
      imagenes: ['a.webp', 'b.webp'],
      precioMinimo: 3000,
      fechaEvento: '2026-12-20T23:00:00',
    })
    expect(e.ubicacion).toEqual({ direccion: 'Calle 123', propia: false, verificada: true })
  })

  it('ignora las fotos que no terminaron de subir y usa un título por defecto', () => {
    const e = eventoParaVistaPrevia(completo({ titulo: '', fotos: [foto('x', 'subiendo'), foto('y.webp')] }), { lugar })
    expect(e.titulo).toBe('Tu evento')
    expect(e.imagenes).toEqual(['y.webp'])
  })

  it('el precio mínimo ignora la preventa vencida salvo que todas lo estén', () => {
    const vencida = tipo({ id: 'a', nombre: 'Early', precio: '2000', ventaHasta: '2026-11-19T23:00' })
    const general = tipo({ id: 'b', precio: '5000' })
    expect(precioMinimoLocal(completo({ cobraEntrada: true, tipos: [vencida, general] }), AHORA)).toBe(5000)
    expect(precioMinimoLocal(completo({ cobraEntrada: true, tipos: [vencida] }), AHORA)).toBe(2000)
    expect(precioMinimoLocal(completo({ cobraEntrada: true, tipos: [{ ...vencida, ventaHasta: '2026-11-21T00:00' }, general] }), AHORA)).toBe(2000)
    expect(precioMinimoLocal(completo(), AHORA)).toBe(0)
    expect(precioMinimoLocal(completo({ cobraEntrada: true, tipos: [] }), AHORA)).toBe(0)
  })

  it('la ubicación propia pisa la del lugar', () => {
    const e = eventoParaVistaPrevia(completo({ ubicacionPropia: true, direccion: 'Parque Central' }), { lugar })
    expect(e.ubicacion).toEqual({ direccion: 'Parque Central', propia: true, verificada: false })
  })
})

describe('fechas', () => {
  it('fechaLocal usa el calendario local', () => {
    expect(fechaLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})
