import { useCallback, useEffect, useRef, useState } from 'react'
import { UserService } from '../services/UserService'
import { relacionTrasRespuesta } from '../utils/estadoBotonSeguir'

/**
 * Relación con otro usuario con acciones optimistas (D14): el botón cambia al estado esperado al instante,
 * se adopta la respuesta del servidor (que es la verdad) y ante un error se vuelve al estado anterior.
 * Un clic mientras hay una petición en vuelo se ignora.
 *
 * - `inicial`: relación ya conocida (p. ej. la que trae el perfil); sin ella se consulta `GET /relacion`.
 * - `onError(error, accion)`: para mostrar el mensaje (la pantalla decide cómo).
 * - `deltaSeguidores`: cuánto cambia el contador de seguidores del otro respecto de la relación inicial.
 */
export function useRelacion(id, { inicial, onError } = {}) {
  const [relacion, setRelacion] = useState(inicial ?? null)
  const [cargando, setCargando] = useState(false)
  const [base, setBase] = useState(Boolean(inicial?.siguiendo))
  const enVuelo = useRef(false)
  const alError = useRef(onError)
  useEffect(() => {
    alError.current = onError
  })

  useEffect(() => {
    if (inicial || !id) return undefined
    let vigente = true
    UserService.relacion(id)
      .then((r) => {
        if (!vigente) return
        setRelacion(r)
        setBase(Boolean(r?.siguiendo))
      })
      .catch((e) => vigente && alError.current?.(e, 'relacion'))
    return () => {
      vigente = false
    }
  }, [id, inicial])

  const ejecutar = useCallback(
    async (accion, esperada, llamada) => {
      if (enVuelo.current || !relacion) return null
      enVuelo.current = true
      const anterior = relacion
      setCargando(true)
      setRelacion(esperada(anterior))
      try {
        const respuesta = await llamada()
        if (respuesta?.estado) setRelacion(relacionTrasRespuesta(anterior, respuesta.estado))
        return respuesta
      } catch (error) {
        setRelacion(anterior)
        alError.current?.(error, accion)
        return null
      } finally {
        enVuelo.current = false
        setCargando(false)
      }
    },
    [relacion]
  )

  const seguir = useCallback(
    () =>
      ejecutar(
        'seguir',
        (r) => (r.privada ? { ...r, solicitado: true } : relacionTrasRespuesta(r, 'SIGUIENDO')),
        () => UserService.seguir(id)
      ),
    [ejecutar, id]
  )

  const dejarDeSeguir = useCallback(
    () => ejecutar('dejarDeSeguir', (r) => relacionTrasRespuesta(r, 'NINGUNO'), () => UserService.dejarDeSeguir(id)),
    [ejecutar, id]
  )

  const aceptar = useCallback(
    () =>
      ejecutar(
        'aceptar',
        (r) => ({ ...r, solicitudRecibidaId: null, teSigue: true, mutuo: Boolean(r.siguiendo) }),
        () => UserService.aceptar(relacion.solicitudRecibidaId)
      ),
    [ejecutar, relacion]
  )

  const rechazar = useCallback(
    () =>
      ejecutar('rechazar', (r) => ({ ...r, solicitudRecibidaId: null }), () => UserService.rechazar(relacion.solicitudRecibidaId)),
    [ejecutar, relacion]
  )

  const deltaSeguidores = relacion ? Number(Boolean(relacion.siguiendo)) - Number(base) : 0

  return { relacion, cargando, deltaSeguidores, seguir, dejarDeSeguir, cancelar: dejarDeSeguir, aceptar, rechazar }
}
