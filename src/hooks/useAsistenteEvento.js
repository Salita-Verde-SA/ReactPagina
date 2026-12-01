import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  actualizarEvento,
  crearBorrador,
  eliminarFotoEvento,
  guardarBorrador,
  obtenerEvento,
  ordenarFotosEvento,
  publicarBorrador,
  subirFotoEvento,
} from '../services/eventosService'
import { misLugares } from '../services/lugaresService'
import {
  MAX_FOTOS,
  PASO_REVISION,
  cuerpoBorrador,
  cuerpoEvento,
  erroresPaso,
  estadoDesdeEvento,
  estadoInicial,
  pasoDeCampo,
  primerPasoIncompleto,
} from '../utils/asistenteEvento'

/** Espera sin cambios antes de guardar el borrador (nunca en cada tecla). */
export const ESPERA_AUTOGUARDADO_MS = 2000

/** Estado del formulario: `cambiar` mezcla campos; `reemplazar` carga uno entero; las fotos tienen sus acciones. */
function reductor(estado, accion) {
  switch (accion.tipo) {
    case 'cambiar':
      return { ...estado, ...accion.cambios }
    case 'reemplazar':
      return accion.estado
    case 'fotos':
      return { ...estado, fotos: accion.fotos }
    default:
      return estado
  }
}

const mensajeDe = (error, respaldo) => (error?.status === 0 || error instanceof TypeError ? 'No pudimos conectar. Revisá tu conexión.' : error?.message || respaldo)

let contadorLocal = 0
const idLocal = () => `local-${(contadorLocal += 1)}`

/**
 * Estado y acciones del asistente de evento. Crear: el borrador se crea en el servidor con la primera foto o el primer
 * guardado; se guarda solo, 2 s después del último cambio y al cambiar de paso. Editar un evento publicado: nada se
 * guarda solo ("Guardar cambios" envía el `PUT`); las fotos siempre pasan por sus endpoints.
 *
 * @param {{ eventoId?: string, lugarInicialId?: string, ahora?: () => Date, alPublicar?: (id: string) => void }} opciones
 */
export function useAsistenteEvento({ eventoId, lugarInicialId, ahora = () => new Date(), alPublicar } = {}) {
  const [estado, despachar] = useReducer(reductor, undefined, () => estadoInicial())
  const [lugares, setLugares] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)
  const [paso, setPaso] = useState(1)
  const [errores, setErrores] = useState({})
  const [intentoFoco, setIntentoFoco] = useState(0)
  const [borradorId, setBorradorId] = useState(eventoId ?? null)
  const [esBorrador, setEsBorrador] = useState(!eventoId)
  const [guardado, setGuardado] = useState('idle') // idle | guardando | guardado | error
  const [errorGuardado, setErrorGuardado] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [errorAccion, setErrorAccion] = useState('')

  const estadoRef = useRef(estado)
  estadoRef.current = estado
  const idRef = useRef(borradorId)
  idRef.current = borradorId
  const ultimoGuardado = useRef('')
  const temporizador = useRef(null)
  const enVuelo = useRef(Promise.resolve())
  const creando = useRef(null)
  const archivos = useRef(new Map()) // id local de foto -> File (para reintentar)
  const montado = useRef(true)
  useEffect(() => {
    montado.current = true
    return () => {
      montado.current = false
      clearTimeout(temporizador.current)
    }
  }, [])

  const modoEdicionPublicado = Boolean(eventoId) && !esBorrador
  const lugar = useMemo(() => lugares.find((l) => String(l.id) === String(estado.lugarId)) ?? null, [lugares, estado.lugarId])
  const lugaresVerificados = useMemo(() => lugares.filter((l) => l.verificado), [lugares])

  // Carga: lugares del gerente y, si se edita, el evento
  useEffect(() => {
    const controlador = new AbortController()
    let vigente = true
    setCargando(true)
    setErrorCarga(null)
    ;(async () => {
      try {
        const [lista, evento] = await Promise.all([
          misLugares({ signal: controlador.signal }).then((l) => (Array.isArray(l) ? l : [])),
          eventoId ? obtenerEvento(eventoId, { signal: controlador.signal }) : Promise.resolve(null),
        ])
        if (!vigente) return
        setLugares(lista)
        if (evento) {
          const cargado = estadoDesdeEvento(evento)
          despachar({ tipo: 'reemplazar', estado: cargado })
          const borrador = evento.estado === 'BORRADOR'
          setEsBorrador(borrador)
          setBorradorId(evento.id)
          ultimoGuardado.current = JSON.stringify(cuerpoBorrador(cargado))
          setPaso(borrador ? primerPasoIncompleto(cargado, ahora()) : 1)
        } else {
          const verificados = lista.filter((l) => l.verificado)
          const elegido = verificados.find((l) => String(l.id) === String(lugarInicialId)) ?? verificados[0] ?? null
          despachar({ tipo: 'reemplazar', estado: estadoInicial({ lugar: elegido }) })
        }
      } catch (error) {
        if (vigente && error?.name !== 'AbortError') {
          setErrorCarga({ noEncontrado: error?.status === 404, mensaje: mensajeDe(error, 'No pudimos cargar el evento.') })
        }
      } finally {
        if (vigente) setCargando(false)
      }
    })()
    return () => {
      vigente = false
      controlador.abort()
    }
    // `ahora` es estable para quien lo llama; se carga una sola vez por evento
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventoId, lugarInicialId])

  // ---- borrador en el servidor ----

  /** Crea el borrador si todavía no existe (una sola vez aunque lo pidan varias acciones a la vez). */
  const asegurarBorrador = useCallback(async () => {
    if (idRef.current) return idRef.current
    if (!creando.current) {
      const lugarId = estadoRef.current.lugarId
      creando.current = crearBorrador(lugarId)
        .then((creado) => {
          idRef.current = creado.id
          if (montado.current) setBorradorId(creado.id)
          return creado.id
        })
        .finally(() => {
          creando.current = null
        })
    }
    return creando.current
  }, [])

  /** Guarda ya el borrador si hay algo distinto de lo último guardado. Devuelve true si quedó guardado. */
  const guardarAhora = useCallback(async () => {
    if (modoEdicionPublicado || !estadoRef.current.lugarId) return true
    clearTimeout(temporizador.current)
    const cuerpo = JSON.stringify(cuerpoBorrador(estadoRef.current))
    if (cuerpo === ultimoGuardado.current && idRef.current) return true
    enVuelo.current = enVuelo.current.then(async () => {
      try {
        const id = await asegurarBorrador()
        if (montado.current) {
          setGuardado('guardando')
          setErrorGuardado('')
        }
        const actual = JSON.stringify(cuerpoBorrador(estadoRef.current))
        await guardarBorrador(id, JSON.parse(actual))
        ultimoGuardado.current = actual
        if (montado.current) setGuardado('guardado')
        return true
      } catch (error) {
        if (montado.current) {
          setGuardado('error')
          setErrorGuardado(mensajeDe(error, 'No pudimos guardar el borrador.'))
        }
        return false
      }
    })
    return enVuelo.current
  }, [asegurarBorrador, modoEdicionPublicado])

  // Autoguardado: 2 s después del último cambio
  const cuerpoActual = useMemo(() => JSON.stringify(cuerpoBorrador(estado)), [estado])
  useEffect(() => {
    if (cargando || modoEdicionPublicado || !estado.lugarId) return undefined
    if (cuerpoActual === ultimoGuardado.current) return undefined
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => {
      guardarAhora()
    }, ESPERA_AUTOGUARDADO_MS)
    return () => clearTimeout(temporizador.current)
  }, [cuerpoActual, cargando, modoEdicionPublicado, estado.lugarId, guardarAhora])

  // ---- campos ----

  const cambiar = useCallback((cambios) => {
    despachar({ tipo: 'cambiar', cambios })
    setErrores((previos) => {
      const claves = Object.keys(cambios)
      if (claves.length === 0) return previos
      const copia = { ...previos }
      let hubo = false
      for (const campo of Object.keys(copia)) {
        // al tocar un campo se limpia su error (y el de sus filas, p. ej. `tipos.0.*` al cambiar `tipos`)
        if (claves.some((c) => campo === c || campo.startsWith(`${c}.`))) {
          delete copia[campo]
          hubo = true
        }
      }
      return hubo ? copia : previos
    })
  }, [])

  // ---- fotos ----

  const fotosActuales = () => estadoRef.current.fotos
  const poner = (fotos) => despachar({ tipo: 'fotos', fotos })

  /** Fotos del servidor (en su orden) seguidas de las que todavía suben o fallaron. */
  const fusionar = (servidor, locales) => [...servidor.map((nombre) => ({ nombre, estado: 'lista' })), ...locales]

  const subirUna = useCallback(
    async (archivo, idFoto) => {
      const marcar = (cambio) => poner(fotosActuales().map((f) => (f.id === idFoto ? { ...f, ...cambio } : f)))
      try {
        const id = await asegurarBorrador()
        marcar({ estado: 'subiendo', progreso: 0, error: '' })
        const respuesta = await subirFotoEvento(id, archivo, { onProgreso: (p) => marcar({ progreso: p }) })
        archivos.current.delete(idFoto)
        const locales = fotosActuales().filter((f) => f.id && f.id !== idFoto && f.estado !== 'lista')
        poner(fusionar(Array.isArray(respuesta?.imagenes) ? respuesta.imagenes : [], locales))
        return true
      } catch (error) {
        marcar({ estado: 'error', error: mensajeDe(error, 'No pudimos subir la foto.') })
        return false
      }
    },
    [asegurarBorrador]
  )

  /** Agrega fotos ya editadas (`File`) al final; suben de a una. Devuelve cuántas entraron en el tope. */
  const agregarFotos = useCallback(
    (lista) => {
      const lugarLibre = Math.max(0, MAX_FOTOS - fotosActuales().length)
      const aceptadas = lista.slice(0, lugarLibre)
      const nuevas = aceptadas.map((archivo) => {
        const id = idLocal()
        archivos.current.set(id, archivo)
        return { id, nombre: '', estado: 'subiendo', progreso: 0, vista: typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(archivo) : '' }
      })
      if (nuevas.length === 0) return Promise.resolve(0)
      poner([...fotosActuales(), ...nuevas])
      // en fila: el servidor agrega al final y devuelve la lista completa
      const terminado = nuevas.reduce((cadena, foto) => cadena.then(() => subirUna(archivos.current.get(foto.id), foto.id)), Promise.resolve())
      return terminado.then(() => aceptadas.length)
    },
    [subirUna]
  )

  const reintentarFoto = useCallback(
    (idFoto) => {
      const archivo = archivos.current.get(idFoto)
      if (archivo) subirUna(archivo, idFoto)
    },
    [subirUna]
  )

  const quitarFoto = useCallback(async (foto) => {
    const antes = fotosActuales()
    if (!foto.nombre) {
      archivos.current.delete(foto.id)
      poner(antes.filter((f) => f !== foto))
      return
    }
    poner(antes.filter((f) => f.nombre !== foto.nombre))
    try {
      const respuesta = await eliminarFotoEvento(idRef.current, foto.nombre)
      const locales = fotosActuales().filter((f) => f.id && f.estado !== 'lista')
      poner(fusionar(Array.isArray(respuesta?.imagenes) ? respuesta.imagenes : [], locales))
    } catch (error) {
      poner(antes)
      setErrorAccion(mensajeDe(error, 'No pudimos quitar la foto.'))
    }
  }, [])

  /** Reordena las fotos ya subidas (`nombres` en el orden nuevo); revierte si el servidor no acepta. */
  const ordenarFotos = useCallback(async (nombres) => {
    const antes = fotosActuales()
    const listas = new Map(antes.filter((f) => f.estado === 'lista').map((f) => [f.nombre, f]))
    const pendientes = antes.filter((f) => f.estado !== 'lista')
    poner([...nombres.map((n) => listas.get(n)).filter(Boolean), ...pendientes])
    try {
      const respuesta = await ordenarFotosEvento(idRef.current, nombres)
      if (Array.isArray(respuesta?.imagenes)) poner(fusionar(respuesta.imagenes, fotosActuales().filter((f) => f.estado !== 'lista')))
    } catch (error) {
      poner(antes)
      setErrorAccion(mensajeDe(error, 'No pudimos cambiar el orden.'))
    }
  }, [])

  // ---- navegación entre pasos ----

  const irAPaso = useCallback(
    (destino) => {
      setErrores({})
      setPaso(destino)
      guardarAhora()
    },
    [guardarAhora]
  )

  /** Valida el paso actual; si falla muestra los errores junto a los campos y pide mover el foco al primero. */
  const validarPaso = useCallback(
    (numero) => {
      const encontrados = erroresPaso(numero, estadoRef.current, ahora())
      setErrores(encontrados)
      if (Object.keys(encontrados).length > 0) setIntentoFoco((n) => n + 1)
      return Object.keys(encontrados).length === 0
    },
    [ahora]
  )

  const siguiente = useCallback(() => {
    if (!modoEdicionPublicado && !validarPaso(paso)) return false
    irAPaso(Math.min(PASO_REVISION, paso + 1))
    return true
  }, [irAPaso, modoEdicionPublicado, paso, validarPaso])

  const atras = useCallback(() => irAPaso(Math.max(1, paso - 1)), [irAPaso, paso])

  /** Errores del servidor (`campos` + `paso`) a los campos del formulario y al paso que corresponde. */
  const aplicarErroresDelServidor = useCallback((error) => {
    const campos = error?.datos?.campos ?? {}
    const claves = Object.keys(campos)
    if (claves.length === 0) return false
    setErrores(Object.fromEntries(claves.map((c) => [c.replace(/\[(\d+)\]/g, '.$1').replace(/^tiposEntrada/, 'tipos'), campos[c]])))
    const pasoServidor = error?.datos?.paso ?? Math.min(...claves.map(pasoDeCampo))
    setPaso(pasoServidor)
    setIntentoFoco((n) => n + 1)
    return true
  }, [])

  // ---- publicar / guardar ----

  const publicar = useCallback(async () => {
    setErrorAccion('')
    if (!validarPaso(PASO_REVISION)) {
      const primero = primerPasoIncompleto(estadoRef.current, ahora())
      setPaso(primero)
      return false
    }
    setOcupado(true)
    try {
      const guardadoOk = await guardarAhora()
      if (!guardadoOk) throw new Error('No pudimos guardar el borrador antes de publicar.')
      const publicado = await publicarBorrador(idRef.current)
      alPublicar?.(publicado?.id ?? idRef.current)
      return true
    } catch (error) {
      if (!aplicarErroresDelServidor(error)) setErrorAccion(mensajeDe(error, 'No pudimos publicar el evento.'))
      return false
    } finally {
      if (montado.current) setOcupado(false)
    }
  }, [aplicarErroresDelServidor, alPublicar, ahora, guardarAhora, validarPaso])

  const guardarCambios = useCallback(async () => {
    setErrorAccion('')
    if (!validarPaso(PASO_REVISION)) {
      setPaso(primerPasoIncompleto(estadoRef.current, ahora()))
      return false
    }
    setOcupado(true)
    try {
      const guardadoEvento = await actualizarEvento(idRef.current, cuerpoEvento(estadoRef.current))
      alPublicar?.(guardadoEvento?.id ?? idRef.current)
      return true
    } catch (error) {
      if (!aplicarErroresDelServidor(error)) setErrorAccion(mensajeDe(error, 'No pudimos guardar los cambios.'))
      return false
    } finally {
      if (montado.current) setOcupado(false)
    }
  }, [aplicarErroresDelServidor, alPublicar, ahora, validarPaso])

  return {
    estado,
    lugar,
    lugares,
    lugaresVerificados,
    cargando,
    errorCarga,
    paso,
    errores,
    intentoFoco,
    borradorId,
    esBorrador,
    modoEdicionPublicado,
    guardado,
    errorGuardado,
    ocupado,
    errorAccion,
    cambiar,
    irAPaso,
    siguiente,
    atras,
    validarPaso,
    agregarFotos,
    reintentarFoto,
    quitarFoto,
    ordenarFotos,
    publicar,
    guardarCambios,
    guardarAhora,
  }
}
