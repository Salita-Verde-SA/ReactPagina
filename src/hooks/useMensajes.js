import { useCallback, useEffect, useRef, useState } from 'react'
import { chatService } from '../services/chatService'
import { aLapida, aplicarEliminados } from '../utils/borradoMensajes'
import { avisarNoLeidosChat, EVENTO_CHAT } from './useNoLeidosChat'

export const INTERVALO_MENSAJES_MS = 2000
/** Tras 2 minutos sin novedades ni actividad se sondea más despacio, hasta que algo vuelva a moverse. */
export const INTERVALO_LENTO_MS = 10000
export const INACTIVIDAD_MS = 120000
const TAMANIO = 30

const INICIAL = {
  mensajes: [],
  hayMas: false,
  vistoHastaId: null,
  soloLectura: false,
  otroEscribiendo: false,
  vistoPor: null,
  escribiendo: [],
  grupo: null,
  cargando: true,
  error: null,
}

/** Une sin duplicar y en orden cronológico (los ids de mensaje son ObjectId: el orden de texto es el temporal). */
function unir(actuales, nuevos) {
  const ids = new Set(actuales.map((m) => m.id))
  const resultado = [...actuales, ...nuevos.filter((m) => !ids.has(m.id))]
  return resultado.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/**
 * Mensajes de una conversación. Carga los últimos 30 y, con la pestaña visible, pide cada 2 s solo los nuevos
 * (`despuesDe`); tras 2 min sin mensajes ni actividad del usuario baja a 10 s y vuelve a 2 s con cualquier
 * novedad (mensaje, "escribiendo", teclado/puntero/foco). Sin pestaña visible no hace peticiones (aborta la que
 * esté en vuelo) y al volver pide de inmediato. Nunca solapa dos sondeos y aborta lo pendiente al desmontar o
 * cambiar de conversación. Expone `otroEscribiendo` (viene en cada respuesta del sondeo). Marca como leídos los mensajes del otro (una vez por
 * mensaje nuevo) solo con la pestaña visible. Cada respuesta trae la `marca` del servidor; el sondeo la reenvía como
 * `cambiosDesde` y los `eliminados` que vuelven se convierten en lápidas. `eliminar` es optimista y se revierte si falla.
 */
export function useMensajes(conversacionId, usuarioId) {
  const [estado, setEstado] = useState(INICIAL)
  const estadoRef = useRef(INICIAL)
  const [visible, setVisible] = useState(() => !document.hidden)
  const marcado = useRef(null)
  const acciones = useRef({})
  const marca = useRef(null) // última marca del servidor: se reenvía como `cambiosDesde`
  const desfase = useRef(0) // hora del servidor - hora local, para decidir "Eliminar para todos"
  const usuarioIdRef = useRef(usuarioId)
  usuarioIdRef.current = usuarioId

  const poner = useCallback((siguiente) => {
    estadoRef.current = typeof siguiente === 'function' ? siguiente(estadoRef.current) : siguiente
    setEstado(estadoRef.current)
  }, [])

  useEffect(() => {
    const alCambiar = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', alCambiar)
    return () => document.removeEventListener('visibilitychange', alCambiar)
  }, [])

  useEffect(() => {
    if (!conversacionId) return undefined
    const control = new AbortController()
    const opciones = { signal: control.signal }
    let enVuelo = false
    let cargada = false
    let ultimaActividad = Date.now()
    let temporizador = null
    let controlSondeo = null
    marcado.current = null
    marca.current = null
    desfase.current = 0
    poner(INICIAL)

    const recordarMarca = (respuesta) => {
      if (!respuesta.marca) return
      marca.current = respuesta.marca
      const hora = Date.parse(respuesta.marca)
      if (!Number.isNaN(hora)) desfase.current = hora - Date.now()
    }

    const aplicar = (respuesta, esUltimos) => {
      recordarMarca(respuesta)
      poner((e) => ({
        ...e,
        mensajes: aplicarEliminados(unir(esUltimos ? [] : e.mensajes, respuesta.mensajes ?? []), respuesta.eliminados),
        hayMas: esUltimos ? Boolean(respuesta.hayMas) : e.hayMas,
        vistoHastaId: respuesta.vistoHastaId ?? null,
        soloLectura: Boolean(respuesta.soloLectura),
        otroEscribiendo: Boolean(respuesta.otroEscribiendo) && !(respuesta.mensajes ?? []).some((m) => m.autorId !== usuarioIdRef.current),
        vistoPor: respuesta.vistoPor ?? null,
        escribiendo: (respuesta.escribiendo ?? []).filter((p) => p.id !== usuarioIdRef.current),
        grupo: respuesta.grupo ?? e.grupo,
        cargando: false,
        error: null,
      }))
    }

    const cargarUltimos = async () => {
      enVuelo = true
      try {
        const respuesta = await chatService.mensajes(conversacionId, { tamanio: TAMANIO }, opciones)
        if (control.signal.aborted) return
        cargada = true
        aplicar(respuesta, true)
      } catch (error) {
        if (!control.signal.aborted) poner((e) => ({ ...e, cargando: false, error }))
      } finally {
        enVuelo = false
      }
    }

    const sondear = async () => {
      if (document.hidden || enVuelo || !cargada) return
      enVuelo = true
      const propio = new AbortController()
      controlSondeo = propio
      const alAbortar = () => propio.abort()
      control.signal.addEventListener('abort', alAbortar)
      try {
        const ultimo = estadoRef.current.mensajes.at(-1)
        const respuesta = await chatService.mensajes(
          conversacionId,
          ultimo ? { despuesDe: ultimo.id, cambiosDesde: marca.current ?? undefined } : { tamanio: TAMANIO },
          { signal: propio.signal }
        )
        if (propio.signal.aborted) return
        if ((respuesta.mensajes ?? []).length > 0 || respuesta.otroEscribiendo || (respuesta.escribiendo ?? []).length > 0) ultimaActividad = Date.now()
        aplicar(respuesta, !ultimo)
      } catch (error) {
        // Un 404 es definitivo (te quitaron, saliste o ya no existe); cualquier otro error se reintenta en el próximo ciclo
        if (error?.status === 404 && !propio.signal.aborted) poner((e) => ({ ...e, error }))
      } finally {
        control.signal.removeEventListener('abort', alAbortar)
        if (controlSondeo === propio) controlSondeo = null
        enVuelo = false
      }
    }

    const programar = () => {
      clearTimeout(temporizador)
      const lento = Date.now() - ultimaActividad >= INACTIVIDAD_MS
      temporizador = setTimeout(async () => {
        await sondear()
        if (!control.signal.aborted) programar()
      }, lento ? INTERVALO_LENTO_MS : INTERVALO_MENSAJES_MS)
    }
    const alActividad = () => {
      const estabaLento = Date.now() - ultimaActividad >= INACTIVIDAD_MS
      ultimaActividad = Date.now()
      if (estabaLento) programar()
    }

    acciones.current = {
      reintentar: () => {
        poner(INICIAL)
        cargarUltimos()
      },
      async cargarAnteriores() {
        const primero = estadoRef.current.mensajes[0]
        if (!primero) return
        const respuesta = await chatService.mensajes(conversacionId, { antesDe: primero.id, tamanio: TAMANIO }, opciones)
        if (control.signal.aborted) return
        poner((e) => ({ ...e, mensajes: unir(e.mensajes, respuesta.mensajes ?? []), hayMas: Boolean(respuesta.hayMas) }))
      },
      actividad: alActividad,
      async enviar(texto) {
        const mensaje = await chatService.enviar(conversacionId, texto)
        alActividad()
        poner((e) => ({ ...e, mensajes: unir(e.mensajes, [mensaje]) }))
        window.dispatchEvent(new CustomEvent(EVENTO_CHAT))
        return mensaje
      },
      async eliminar(mensaje, alcance) {
        const restaurar = () =>
          poner((e) => ({
            ...e,
            mensajes: e.mensajes.some((m) => m.id === mensaje.id)
              ? e.mensajes.map((m) => (m.id === mensaje.id ? mensaje : m))
              : unir(e.mensajes, [mensaje]),
          }))
        poner((e) => ({
          ...e,
          mensajes:
            alcance === 'mi'
              ? e.mensajes.filter((m) => m.id !== mensaje.id)
              : e.mensajes.map((m) => (m.id === mensaje.id ? aLapida(m) : m)),
        }))
        try {
          const respuesta = await chatService.eliminar(conversacionId, mensaje.id, alcance)
          if (alcance === 'todos' && respuesta) {
            poner((e) => ({ ...e, mensajes: e.mensajes.map((m) => (m.id === mensaje.id ? { ...m, ...respuesta } : m)) }))
          }
          window.dispatchEvent(new CustomEvent(EVENTO_CHAT)) // ocultar un mensaje sin leer baja mi contador
        } catch (error) {
          restaurar()
          throw error
        }
      },
    }

    cargarUltimos()
    programar()
    const alCambiarVisibilidad = () => {
      if (document.hidden) controlSondeo?.abort() // sondeo viejo: no esperar su respuesta
      else {
        alActividad()
        sondear()
      }
    }
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    const eventosActividad = ['keydown', 'pointerdown', 'focus']
    eventosActividad.forEach((n) => window.addEventListener(n, alActividad))
    return () => {
      control.abort()
      clearTimeout(temporizador)
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      eventosActividad.forEach((n) => window.removeEventListener(n, alActividad))
    }
  }, [conversacionId, poner])

  // Marcar leídos: último mensaje del otro aún no marcado, solo con la pestaña visible
  useEffect(() => {
    if (!conversacionId || !visible) return
    const ajeno = [...estado.mensajes].reverse().find((m) => m.autorId !== usuarioId)
    if (!ajeno || marcado.current === ajeno.id) return
    const anterior = marcado.current
    marcado.current = ajeno.id
    chatService
      .marcarLeidos(conversacionId)
      .then((n) => avisarNoLeidosChat(n))
      .catch(() => {
        marcado.current = anterior
      })
  }, [estado.mensajes, conversacionId, usuarioId, visible])

  const reintentar = useCallback(() => acciones.current.reintentar?.(), [])
  const cargarAnteriores = useCallback(() => acciones.current.cargarAnteriores?.(), [])
  const enviar = useCallback((texto) => acciones.current.enviar(texto), [])
  const eliminar = useCallback((mensaje, alcance) => acciones.current.eliminar(mensaje, alcance), [])
  const ahoraServidor = useCallback(() => Date.now() + desfase.current, [])

  const avisarActividad = useCallback(() => acciones.current.actividad?.(), [])
  const avisarEscribiendo = useCallback(() => {
    acciones.current.actividad?.()
    if (conversacionId) chatService.escribiendo(conversacionId).catch(() => {})
  }, [conversacionId])

  return { ...estado, reintentar, cargarAnteriores, enviar, eliminar, ahoraServidor, avisarActividad, avisarEscribiendo }
}
