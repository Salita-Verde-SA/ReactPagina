import { describe, it, expect } from 'vitest'
import { TEXTOS, chatBorrado, textoDeError } from './textos'

describe('TEXTOS: copy centralizado', () => {
  it('los estados de error y borde con humor tienen exactamente el copy acordado', () => {
    expect(TEXTOS.error404.titulo).toBe('Error 404')
    expect(TEXTOS.error404.texto).toBe('Esta página no existe. La borraron o estás de joda y no te diste cuenta.')
    expect(TEXTOS.error404.accion).toBe('Volver al inicio')
    expect(TEXTOS.error404.accionSecundaria).toBe('Buscar eventos')
    expect(TEXTOS.error403.texto).toBe('Esta zona es VIP y no estás en la lista.')
    expect(TEXTOS.carritoVacio.texto).toBe('Tu carrito está más vacío que un boliche a las 22.')
    expect(TEXTOS.carritoVacio.accion).toBe('Buscar eventos')
    expect(TEXTOS.sinEventos.texto).toBe('Hoy está tranqui por acá. Probá con otra fecha o localidad.')
    expect(TEXTOS.sinEventos.accion).toBe('Limpiar filtros')
    expect(TEXTOS.errorServidor.texto).toBe('Se cortó la música: no pudimos conectar con el servidor.')
    expect(TEXTOS.sinConexion.texto).toBe('Sin señal, como en el baño del boliche. Revisá tu conexión.')
    expect(TEXTOS.sesionVencida.texto).toBe('Se terminó la noche. Iniciá sesión de nuevo para seguir.')
    expect(TEXTOS.sesionVencida.accion).toBe('Iniciar sesión')
    expect(TEXTOS.sinAmigos.texto).toBe('Todavía no seguís a nadie. La noche es mejor acompañado.')
    expect(TEXTOS.sinAmigos.accion).toBe('Buscar amigos')
    expect(TEXTOS.errorInesperado.texto).toBe('Algo se rompió en la pista. Recargá la página.')
    expect(TEXTOS.errorInesperado.accion).toBe('Recargar')
    expect(TEXTOS.sesionCerrada).toBe('Nos vemos en la próxima salida.')
    expect(TEXTOS.cargaLarga).toBe('Calentando la previa…')
  })

  it('los estados informativos tienen copy simple y accionable, sin chistes', () => {
    expect(TEXTOS.favoritosVacio.texto).toBe('Acá van a estar los eventos que marques como favoritos.')
    expect(TEXTOS.favoritosVacio.accion).toBe('Explorar eventos')
    expect(TEXTOS.notificacionesVacio.texto).toBeTruthy()
    expect(TEXTOS.busquedaVacia.texto).toBeTruthy()
  })

  it('cada estado con acción tiene texto y acción no vacíos', () => {
    for (const [clave, valor] of Object.entries(TEXTOS)) {
      if (typeof valor === 'string') {
        expect(valor.length, clave).toBeGreaterThan(0)
        continue
      }
      expect(valor.texto?.length, `${clave}.texto`).toBeGreaterThan(0)
      if ('accion' in valor) expect(valor.accion.length, `${clave}.accion`).toBeGreaterThan(0)
    }
  })

  it('los errores no piden perdón', () => {
    for (const clave of ['error404', 'error403', 'errorServidor', 'sinConexion', 'sesionVencida', 'errorInesperado']) {
      expect(TEXTOS[clave].texto).not.toMatch(/perd[óo]n|lo sentimos|disculp/i)
    }
  })
})

describe('textoDeError()', () => {
  it('un fallo de red (TypeError) es "sin conexión"', () => {
    expect(textoDeError(new TypeError('Failed to fetch'))).toBe(TEXTOS.sinConexion.texto)
  })
  it('un 5xx es error de servidor', () => {
    expect(textoDeError({ status: 500, message: 'Error 500 en la petición' })).toBe(TEXTOS.errorServidor.texto)
    expect(textoDeError({ status: 503 })).toBe(TEXTOS.errorServidor.texto)
  })
  it('un 401 es sesión vencida', () => {
    expect(textoDeError({ status: 401, message: 'No autenticado' })).toBe(TEXTOS.sesionVencida.texto)
  })
  it('otros errores conservan su mensaje y, sin mensaje, el respaldo', () => {
    expect(textoDeError({ status: 409, message: 'El email ya existe' })).toBe('El email ya existe')
    expect(textoDeError({ status: 400 }, 'No se pudo guardar')).toBe('No se pudo guardar')
    expect(textoDeError(null, 'Respaldo')).toBe('Respaldo')
  })

  it('el copy de borrado de mensajes es simple, en voseo y con el nombre como marcador', () => {
    expect(chatBorrado.lapidaOtro).toBe('Se eliminó este mensaje')
    expect(chatBorrado.lapidaPropia).toBe('Eliminaste este mensaje')
    expect(chatBorrado.confirmarTodosMensaje).toContain('{nombre}')
    expect(chatBorrado.confirmarMiMensaje).toContain('{nombre}')
    for (const [clave, texto] of Object.entries(chatBorrado)) {
      expect(texto.length, clave).toBeGreaterThan(0)
      expect(texto, clave).not.toMatch(/perd[óo]n|lo sentimos|disculp/i)
    }
  })
})
