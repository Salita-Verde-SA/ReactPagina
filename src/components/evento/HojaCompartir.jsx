import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { chatService } from '../../services/chatService'
import { compartirEvento as textos, textoDeError } from '../../utils/textos'
import { urlPortada } from '../../utils/imagenes'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import EstadoVacio from '../ui/EstadoVacio'
import FilaUsuario from '../ui/FilaUsuario'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import '../../css/paginas/compartir.css'

export const MAX_DESTINATARIOS = 7
const MAX_RECIENTES = 8
const DEBOUNCE_MS = 250
const MAX_TEXTO = 1000

const corto = (fecha, opciones) => new Intl.DateTimeFormat('es-AR', opciones).format(fecha).replace('.', '')

/** "sáb 28 nov, 23:30 en Club Vértigo" (cada parte solo si existe). */
function lineaDelEvento(evento, lugarNombre) {
  const fecha = evento.fechaEvento ? new Date(evento.fechaEvento) : null
  const dia = fecha && !Number.isNaN(fecha.getTime())
    ? `${corto(fecha, { weekday: 'short' })} ${fecha.getDate()} ${corto(fecha, { month: 'short' })}`
    : ''
  const cuando = [dia, evento.horaEvento].filter(Boolean).join(', ')
  return [cuando, lugarNombre && `en ${lugarNombre}`].filter(Boolean).join(' ')
}

/**
 * Hoja "Compartir este evento": opciones de enlace (copiar / otras apps) y, con sesión, envío por mensaje privado a
 * hasta 7 amigos con un mensaje opcional. Sobre `HojaDialogo` (el pie fijo va dentro del cuerpo, pegado abajo).
 */
function HojaCompartir({ evento, lugarNombre, onCerrar }) {
  const { autenticado } = useAuth()
  const { avisar } = useToast()
  const url = `${window.location.origin}/evento/${evento.id}`
  const compartirNativo = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const [copiado, setCopiado] = useState(false)
  const [fallaCopia, setFallaCopia] = useState(false)
  const campoEnlace = useRef(null)

  const [consulta, setConsulta] = useState('')
  const [base, setBase] = useState({ cargando: autenticado, personas: [], error: false })
  const [encontrados, setEncontrados] = useState(null) // null = sin búsqueda activa
  const [buscando, setBuscando] = useState(false)
  const [seleccion, setSeleccion] = useState([])
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  // Recientes escribibles; sin conversaciones, los amigos candidatos
  useEffect(() => {
    if (!autenticado) return undefined
    const controlador = new AbortController()
    const opciones = { signal: controlador.signal }
    chatService
      .listar(0, 20, opciones)
      .then((pagina) => {
        const recientes = (pagina?.contenido ?? []).filter((c) => !c.soloLectura).slice(0, MAX_RECIENTES).map((c) => c.usuario)
        if (recientes.length > 0) return recientes
        return chatService.candidatos('', opciones).then((candidatos) => candidatos?.contenido ?? [])
      })
      .then((personas) => !controlador.signal.aborted && setBase({ cargando: false, personas, error: false }))
      .catch((fallo) => {
        if (controlador.signal.aborted || fallo?.name === 'AbortError') return
        setBase({ cargando: false, personas: [], error: true })
      })
    return () => controlador.abort()
  }, [autenticado])

  // Búsqueda entre los amigos candidatos: debounce y aborto de la anterior
  useEffect(() => {
    const q = consulta.trim()
    if (!autenticado || !q) {
      setEncontrados(null)
      setBuscando(false)
      return undefined
    }
    setBuscando(true)
    const controlador = new AbortController()
    const espera = setTimeout(() => {
      chatService
        .candidatos(q, { signal: controlador.signal })
        .then((pagina) => {
          if (controlador.signal.aborted) return
          setEncontrados(pagina?.contenido ?? [])
          setBuscando(false)
        })
        .catch((fallo) => {
          if (controlador.signal.aborted || fallo?.name === 'AbortError') return
          setEncontrados([])
          setBuscando(false)
        })
    }, DEBOUNCE_MS)
    return () => {
      clearTimeout(espera)
      controlador.abort()
    }
  }, [consulta, autenticado])

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setFallaCopia(false)
      setCopiado(true)
      avisar({ tipo: 'exito', texto: textos.copiado })
    } catch {
      setFallaCopia(true)
    }
  }

  // El enlace queda seleccionado cuando falla la copia: así se copia con un gesto
  useEffect(() => {
    if (fallaCopia) campoEnlace.current?.select()
  }, [fallaCopia])

  const compartirEnOtrasApps = async () => {
    try {
      await navigator.share({ title: evento.titulo, text: `${evento.titulo}: mirá este evento en Rumble`, url })
    } catch (fallo) {
      if (fallo?.name === 'AbortError') return
      avisar({ tipo: 'error', texto: textos.errorOtrasApps })
    }
  }

  const topeAlcanzado = seleccion.length >= MAX_DESTINATARIOS
  const estaElegida = (id) => seleccion.some((p) => p.id === id)
  const alternar = (persona) => {
    setError('')
    setSeleccion((actual) => {
      if (actual.some((p) => p.id === persona.id)) return actual.filter((p) => p.id !== persona.id)
      return actual.length >= MAX_DESTINATARIOS ? actual : [...actual, persona]
    })
  }

  const enviar = async () => {
    if (seleccion.length === 0 || enviando) return
    setEnviando(true)
    setError('')
    try {
      const respuesta = await chatService.compartirEvento(evento.id, seleccion.map((p) => p.id), texto)
      const enviados = respuesta?.enviados ?? []
      const noEnviados = respuesta?.noEnviados ?? []
      if (enviados.length === 0) {
        setError(textos.ningunoEnviado)
        return
      }
      const primero = seleccion.find((p) => p.id === enviados[0].usuarioId)
      const aviso = enviados.length === 1 ? textos.enviadoA(primero?.nombre || primero?.username || '') : textos.enviadoAVarios(enviados.length)
      avisar({ tipo: 'exito', texto: noEnviados.length > 0 ? `${aviso}. ${textos.noSePudo(noEnviados.length)}` : aviso })
      onCerrar()
    } catch (fallo) {
      setError(textoDeError(fallo, textos.errorEnviar))
    } finally {
      setEnviando(false)
    }
  }

  const personas = encontrados ?? base.personas
  const sinAmigos = !base.cargando && !base.error && base.personas.length === 0 && encontrados === null
  const sinResultados = encontrados !== null && encontrados.length === 0 && !buscando
  const hayEnlaceVisible = !compartirNativo || fallaCopia

  const etiquetaCopiar = copiado ? textos.copiado : textos.copiar

  return (
    <HojaDialogo titulo={textos.titulo} onCerrar={onCerrar}>
      <div className="ui-compartir">
        <div className="ui-compartir__evento">
          <img src={urlPortada(evento)} alt="" />
          <div>
            <b>{evento.titulo}</b>
            <span>{lineaDelEvento(evento, lugarNombre)}</span>
          </div>
        </div>

        <div className={`ui-compartir__enlace${compartirNativo ? ' ui-compartir__enlace--tiles' : ''}`}>
          {compartirNativo && (
            <div className="ui-compartir__opciones">
              <button type="button" className={`ui-compartir__opcion${copiado ? ' ui-compartir__opcion--hecha' : ''}`} onClick={copiar}>
                <Icono nombre={copiado ? 'check' : 'enlace'} />
                <span>{etiquetaCopiar}</span>
                <small>{textos.pegalo}</small>
              </button>
              <button type="button" className="ui-compartir__opcion" onClick={compartirEnOtrasApps}>
                <Icono nombre="mas-opciones" />
                <span>{textos.otrasApps}</span>
                <small>{textos.otrasAppsDetalle}</small>
              </button>
            </div>
          )}
          {hayEnlaceVisible && (
            <div className="ui-compartir__campo">
              <Icono nombre="enlace" />
              <input ref={campoEnlace} type="text" readOnly value={url} aria-label={textos.campoEnlace} onFocus={(e) => e.target.select()} />
              {!compartirNativo && (
                <Boton variante="secundario" onClick={copiar}>
                  {etiquetaCopiar}
                </Boton>
              )}
            </div>
          )}
          {fallaCopia && <p className="ui-compartir__ayuda">{textos.copiarDesdeAca}</p>}
        </div>

        {autenticado && (
          <>
            <Campo
              etiqueta={textos.buscar}
              etiquetaFlotante
              icono="buscar"
              type="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              autoComplete="off"
            />

            <p className="ui-compartir__etiqueta">{textos.enviarPorMensaje}</p>
            {base.error && <Alerta variante="error">{textos.errorCargar}</Alerta>}
            {sinAmigos && <EstadoVacio icono="amigos" texto={textos.sinAmigos} />}
            {sinResultados && <p className="ui-compartir__ayuda">{textos.sinResultados}</p>}
            {topeAlcanzado && <p className="ui-compartir__ayuda" role="status">{textos.tope(MAX_DESTINATARIOS)}</p>}

            <div className="ui-compartir__lista">
              {personas.map((persona) => {
                const elegida = estaElegida(persona.id)
                const bloqueada = topeAlcanzado && !elegida
                const nombre = nombreVisible(persona)
                return (
                  <div
                    key={persona.id}
                    role="checkbox"
                    aria-checked={elegida}
                    aria-disabled={bloqueada ? 'true' : undefined}
                    tabIndex={bloqueada ? -1 : 0}
                    className={`ui-compartir__fila${elegida ? ' ui-compartir__fila--elegida' : ''}`}
                    onClick={() => !bloqueada && alternar(persona)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault()
                        if (!bloqueada) alternar(persona)
                      }
                    }}
                  >
                    <FilaUsuario
                      nombre={nombre}
                      username={persona.username}
                      foto={urlFotoUsuario(persona)}
                      verificado={persona.verificado === true}
                      accion={<span className="ui-compartir__marca" aria-hidden="true">{elegida && <Icono nombre="check" />}</span>}
                    />
                  </div>
                )
              })}
            </div>

            <div className="ui-compartir__pie">
              <Campo
                etiqueta={textos.mensaje}
                etiquetaFlotante
                value={texto}
                maxLength={MAX_TEXTO}
                disabled={enviando}
                onChange={(e) => setTexto(e.target.value)}
              />
              {error && <Alerta variante="error">{error}</Alerta>}
              <Boton variante="primario" className="ui-compartir__enviar" disabled={seleccion.length === 0 || enviando} onClick={enviar}>
                {!enviando && <Icono nombre="enviar" />}
                {enviando ? textos.enviando : seleccion.length === 0 ? textos.enviar : textos.enviarA(seleccion.length)}
              </Boton>
            </div>
          </>
        )}
      </div>
    </HojaDialogo>
  )
}

export default HojaCompartir
