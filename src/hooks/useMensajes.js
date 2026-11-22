import { useCallback, useEffect, useRef, useState } from 'react'
import { chatService } from '../services/chatService'
import { avisarNoLeidosChat } from './useNoLeidosChat'

export const INTERVALO_MENSAJES_MS = 4000
const TAMANIO = 30

const INICIAL = { mensajes: [], hayMas: false, vistoHastaId: null, soloLectura: false, cargando: true, error: null }

/** Une sin duplicar y en orden cronológico (los ids de mensaje son ObjectId: el orden de texto es el temporal). */
function unir(actuales, nuevos) {
  const ids = new Set(actuales.map((m) => m.id))
  const resultado = [...actuales, ...nuevos.filter((m) => !ids.has(m.id))]
  return resultado.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/**
 * Mensajes de una conversación. Carga los últimos 30 y, con la pestaña visible, pide cada 4 s solo los nuevos
 * (`despuesDe`); sin pestaña visible no hace peticiones y al volver pide de inmediato. Nunca solapa dos sondeos y
 * aborta lo pendiente al desmontar o cambiar de conversación. Marca como leídos los mensajes del otro (una vez por
 * mensaje nuevo) solo con la pestaña visible.
 */
export function useMensajes(conversacionId, usuarioId) {
  const [estado, setEstado] = useState(INICIAL)
  const estadoRef = useRef(INICIAL)
  const [visible, setVisible] = useState(() => !document.hidden)
  const marcado = useRef(null)
  const acciones = useRef({})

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
    marcado.current = null
    poner(INICIAL)

    const aplicar = (respuesta, esUltimos) =>
      poner((e) => ({
        ...e,
        mensajes: unir(esUltimos ? [] : e.mensajes, respuesta.mensajes ?? []),
        hayMas: esUltimos ? Boolean(respuesta.hayMas) : e.hayMas,
        vistoHastaId: respuesta.vistoHastaId ?? null,
        soloLectura: Boolean(respuesta.soloLectura),
        cargando: false,
        error: null,
      }))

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
      try {
        const ultimo = estadoRef.current.mensajes.at(-1)
        const respuesta = await chatService.mensajes(
          conversacionId,
          ultimo ? { despuesDe: ultimo.id } : { tamanio: TAMANIO },
          opciones
        )
        if (!control.signal.aborted) aplicar(respuesta, !ultimo)
      } catch {
        // se reintenta en el próximo ciclo
      } finally {
        enVuelo = false
      }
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
      async enviar(texto) {
        const mensaje = await chatService.enviar(conversacionId, texto)
        poner((e) => ({ ...e, mensajes: unir(e.mensajes, [mensaje]) }))
        window.dispatchEvent(new CustomEvent('rumble:chat-no-leidos'))
        return mensaje
      },
    }

    cargarUltimos()
    const intervalo = setInterval(sondear, INTERVALO_MENSAJES_MS)
    const alVolver = () => {
      if (!document.hidden) sondear()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      control.abort()
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', alVolver)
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

  return { ...estado, reintentar, cargarAnteriores, enviar }
}
