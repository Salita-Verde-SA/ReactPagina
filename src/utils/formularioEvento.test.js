import { describe, it, expect } from 'vitest'
import { publicacionDesdeForm, formDesdePublicacion, formularioVacio, generosParaTipoLugar } from './formularioEvento'

const formBase = (extra = {}) => ({
  ...formularioVacio(),
  titulo: 'Noche Techno',
  descripcion: 'Una gran noche',
  fechaEvento: '2026-12-05T22:00',
  idLugarSeleccionado: 'l1',
  tipoEvento: 'techno',
  capacidadMaximaHabilitada: '800',
  contactoPublico: 'hola@club.com',
  ...extra,
})

describe('publicacionDesdeForm', () => {
  it('arma el cuerpo con fecha ISO, hora HH:mm y números', () => {
    const body = publicacionDesdeForm(
      formBase({
        cobraEntrada: true,
        entradasTotales: '300',
        tiposEntrada: [
          { id: 1, nombre: ' General ', precio: '1500.50', cupo: '200' },
          { id: 2, nombre: 'VIP', precio: '4000', cupo: '' },
        ],
      }),
      { tipoLugar: 'BOLICHE' }
    )
    expect(body.fechaEvento).toBe('2026-12-05T22:00:00')
    expect(body.horaEvento).toBe('22:00')
    expect(body.lugarId).toBe('l1')
    expect(body.genero).toBe('techno')
    expect(body.contenido).toBe('Una gran noche')
    expect(body.etiquetas).toEqual(['techno', 'BOLICHE'])
    expect(body.entradasTotales).toBe(300)
    expect(body.capacidadMaximaHabilitada).toBe(800)
    expect(body.cobraEntrada).toBe(true)
    expect(body.tiposEntrada).toEqual([
      { nombre: 'General', precio: 1500.5, cupo: 200 },
      { nombre: 'VIP', precio: 4000, cupo: null },
    ])
  })

  it('no incluye campos de servidor ni publicadorId', () => {
    const body = publicacionDesdeForm(formBase())
    for (const campo of ['publicadorId', 'likes', 'comentarios', 'visible', 'entradasDisponibles', 'imagenPortada', 'id']) {
      expect(body).not.toHaveProperty(campo)
    }
  })

  it('evento gratis: sin tipos de entrada y sin edad mínima', () => {
    const body = publicacionDesdeForm(formBase({ cobraEntrada: false, entradasTotales: '', verificacionEdad: false, edadMinima: '18' }))
    expect(body.cobraEntrada).toBe(false)
    expect(body.tiposEntrada).toEqual([])
    expect(body.entradasTotales).toBe(0)
    expect(body.edadMinima).toBeNull()
  })

  it('con verificación de edad envía la edad mínima numérica', () => {
    const body = publicacionDesdeForm(formBase({ verificacionEdad: true, edadMinima: '18' }))
    expect(body.verificacionEdad).toBe(true)
    expect(body.edadMinima).toBe(18)
  })

  it('acepta fecha con segundos sin duplicarlos y deja hora nula si no hay fecha', () => {
    expect(publicacionDesdeForm(formBase({ fechaEvento: '2026-12-05T22:00:00' })).fechaEvento).toBe('2026-12-05T22:00:00')
    expect(publicacionDesdeForm(formBase({ fechaEvento: '' })).horaEvento).toBeNull()
  })
})

describe('formDesdePublicacion', () => {
  const publicacion = {
    id: 'p1', publicadorId: 'a1', lugarId: 'l1', genero: 'techno', titulo: 'Noche Techno', contenido: 'Una gran noche',
    fechaEvento: '2026-12-05T22:00:00', horaEvento: '22:00', likes: 3, visible: true, entradasTotales: 300,
    cobraEntrada: true, tiposEntrada: [{ nombre: 'General', precio: 1500.5, cupo: 200 }, { nombre: 'VIP', precio: 4000, cupo: null }],
    verificacionEdad: true, edadMinima: 18, capacidadMaximaHabilitada: 800, linkUbicacion: 'https://maps.app/x',
    contactoPublico: 'hola@club.com', esAccesible: true, aceptaMercadoPago: true, generaQrUnico: true,
    tieneColaboradores: true, colaboradoresTexto: 'DJ Invitado', tipoLugar: 'BOLICHE',
  }

  it('precarga todos los campos, incluidos los tipos de entrada', () => {
    const form = formDesdePublicacion(publicacion)
    expect(form).toMatchObject({
      titulo: 'Noche Techno', descripcion: 'Una gran noche', fechaEvento: '2026-12-05T22:00',
      idLugarSeleccionado: 'l1', tipoEvento: 'techno', entradasTotales: '300', cobraEntrada: true,
      verificacionEdad: true, edadMinima: '18', capacidadMaximaHabilitada: '800', esAccesible: true,
      aceptaMercadoPago: true, generaQrUnico: true, tieneColaboradores: true, colaboradoresTexto: 'DJ Invitado',
    })
    expect(form.tiposEntrada.map(({ nombre, precio, cupo }) => ({ nombre, precio, cupo }))).toEqual([
      { nombre: 'General', precio: '1500.5', cupo: '200' },
      { nombre: 'VIP', precio: '4000', cupo: '' },
    ])
    expect(new Set(form.tiposEntrada.map((t) => t.id)).size).toBe(2)
  })

  it('evento gratis sin tipos: deja una fila vacía y campos opcionales vacíos', () => {
    const form = formDesdePublicacion({ ...publicacion, cobraEntrada: false, tiposEntrada: [], verificacionEdad: false, edadMinima: null, entradasTotales: 0, capacidadMaximaHabilitada: null, linkUbicacion: null })
    expect(form.tiposEntrada).toHaveLength(1)
    expect(form.edadMinima).toBe('')
    expect(form.entradasTotales).toBe('')
    expect(form.capacidadMaximaHabilitada).toBe('')
    expect(form.linkUbicacion).toBe('')
  })

  it('es inversa de publicacionDesdeForm', () => {
    const body = publicacionDesdeForm(formDesdePublicacion(publicacion), { tipoLugar: 'BOLICHE' })
    expect(body).toMatchObject({
      titulo: publicacion.titulo, contenido: publicacion.contenido, lugarId: 'l1', genero: 'techno',
      fechaEvento: publicacion.fechaEvento, horaEvento: '22:00', entradasTotales: 300, cobraEntrada: true,
      tiposEntrada: publicacion.tiposEntrada, verificacionEdad: true, edadMinima: 18, capacidadMaximaHabilitada: 800,
      linkUbicacion: publicacion.linkUbicacion, contactoPublico: publicacion.contactoPublico, esAccesible: true,
      aceptaMercadoPago: true, generaQrUnico: true, tieneColaboradores: true, colaboradoresTexto: 'DJ Invitado',
    })
    const gratis = { ...publicacion, cobraEntrada: false, tiposEntrada: [], verificacionEdad: false, edadMinima: null, entradasTotales: 0 }
    expect(publicacionDesdeForm(formDesdePublicacion(gratis))).toMatchObject({
      cobraEntrada: false, tiposEntrada: [], verificacionEdad: false, edadMinima: null, entradasTotales: 0,
    })
  })
})

describe('generosParaTipoLugar', () => {
  it('devuelve los géneros del tipo de lugar con id (slug) y etiqueta', () => {
    const ids = generosParaTipoLugar('BOLICHE').map((g) => g.id)
    expect(ids).toEqual(['techno', 'cachengue', 'trap', 'reggaeton', 'electronica'])
    expect(generosParaTipoLugar('BAR').map((g) => g.id)).toContain('cerveceria')
  })

  it('para tipos sin subtipos propios o desconocidos devuelve todos los géneros', () => {
    expect(generosParaTipoLugar('MUSEO').length).toBeGreaterThanOrEqual(12)
    expect(generosParaTipoLugar(undefined).map((g) => g.id)).toContain('techno')
  })
})
