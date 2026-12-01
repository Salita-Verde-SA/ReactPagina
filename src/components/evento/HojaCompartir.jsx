import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { chatService } from '../../services/chatService'
import { compartirContenido, compartirEvento as textos, textoDeError } from '../../utils/textos'
import { normalizar } from '../../utils/desplegable'
import { urlPortada } from '../../utils/imagenes'
import { lugaresData } from '../../utils/catalogos'
import { LOCALIDADES } from '../../utils/localidades'
import { urlImagenLugar as urlImagen } from '../../utils/imagenes'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { useToast } from '../feedback/Toast'
import Alerta from '../ui/Alerta'
import Avatar from '../ui/Avatar'
import AvataresApilados from '../ui/AvataresApilados'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import EstadoVacio from '../ui/EstadoVacio'
import FilaUsuario from '../ui/FilaUsuario'
import HojaDialogo from '../ui/HojaDialogo'
import Icono from '../ui/Icono'
import NombreUsuario from '../ui/NombreUsuario'
import TickVerificado from '../ui/TickVerificado'
import '../../css/paginas/compartir.css'

export const MAX_DESTINATARIOS = 7
/** El servidor acepta hasta 3 grupos por envío. */
export const MAX_GRUPOS = 3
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

/** Un grupo como destino: `id` es el de la conversación; las personas son tarjetas de usuario. */
function itemDeGrupo(conversacion) {
  const { grupo } = conversacion
  return {
    id: conversacion.id,
    esGrupo: true,
    nombre: grupo.nombre,
    avatares: grupo.avatares ?? [],
    total: Math.max((grupo.cantidadMiembros ?? 1) - 1, (grupo.avatares ?? []).length),
    cantidad: grupo.cantidadMiembros ?? 0,
  }
}

/** Lo que describe a cada contenido: enlace, nombre, texto nativo, servicio y fila de vista previa. */
function describirContenido(contenido) {
  if (contenido.tipo === 'lugar') {
    const { lugar } = contenido
    const tipo = lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label
    const localidad = LOCALIDADES.find((l) => l.id === lugar.localidad)?.nombre ?? lugar.localidad
    const imagen = urlImagen(lugar.logo) ?? urlImagen((lugar.fotos ?? [])[0])
    return {
      url: `${window.location.origin}/lugar/${lugar.id}`,
      nombre: lugar.nombre,
      enviar: (...args) => chatService.compartirLugar(lugar.id, ...args),
      fila: (
        <div className="ui-compartir__evento">
          {imagen ? (
            <img src={imagen} alt="" />
          ) : (
            <span className="ui-compartir__icono" aria-hidden="true">
              <Icono nombre={lugar.tipo ?? 'edificio'} />
            </span>
          )}
          <div>
            <b>
              {lugar.nombre}
              {lugar.verificado && <TickVerificado tamanio="sm" />}
            </b>
            <span>{[tipo, localidad].filter(Boolean).join(' · ')}</span>
          </div>
        </div>
      ),
    }
  }
  if (contenido.tipo === 'perfil') {
    const { perfil } = contenido
    const nombre = nombreVisible(perfil)
    return {
      url: `${window.location.origin}/perfil/${perfil.username}`,
      nombre,
      enviar: (...args) => chatService.compartirPerfil(perfil.id, ...args),
      fila: (
        <div className="ui-compartir__evento ui-compartir__evento--persona">
          <Avatar src={urlFotoUsuario(perfil)} nombre={nombre} tamanio="md" />
          <div>
            <b>
              <NombreUsuario verificado={perfil.verificado === true}>{nombre}</NombreUsuario>
            </b>
            <span>@{perfil.username}</span>
          </div>
        </div>
      ),
    }
  }
  const { evento, lugarNombre } = contenido
  return {
    url: `${window.location.origin}/evento/${evento.id}`,
    nombre: evento.titulo,
    enviar: (...args) => chatService.compartirEvento(evento.id, ...args),
    fila: (
      <div className="ui-compartir__evento">
        <img src={urlPortada(evento)} alt="" />
        <div>
          <b>{evento.titulo}</b>
          <span>{lineaDelEvento(evento, lugarNombre)}</span>
        </div>
      </div>
    ),
  }
}

/**
 * Hoja "Compartir este evento | lugar | perfil": opciones de enlace (copiar / otras apps) y, con sesión, envío por
 * mensaje privado a hasta 7 amigos y grupos (máximo 3 grupos) con un mensaje opcional. `contenido` es
 * `{ tipo: 'evento', evento, lugarNombre } | { tipo: 'lugar', lugar } | { tipo: 'perfil', perfil }`; las props
 * `evento` y `lugarNombre` siguen valiendo para el evento. Sobre `HojaDialogo` (el pie fijo va dentro del cuerpo).
 */
function HojaCompartir({ contenido, evento, lugarNombre, onCerrar }) {
  const { autenticado } = useAuth()
  const { avisar } = useToast()
  const descripcion = describirContenido(contenido ?? { tipo: 'evento', evento, lugarNombre })
  const { url } = descripcion
  const tipoContenido = contenido?.tipo ?? 'evento'
  const copy = compartirContenido[tipoContenido]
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
        const recientes = (pagina?.contenido ?? [])
          .filter((c) => c.tipo === 'GRUPO' || !c.soloLectura)
          .slice(0, MAX_RECIENTES)
          .map((c) => (c.tipo === 'GRUPO' ? itemDeGrupo(c) : c.usuario))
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
      await navigator.share({ title: descripcion.nombre, text: copy.textoNativo(descripcion.nombre), url })
    } catch (fallo) {
      if (fallo?.name === 'AbortError') return
      avisar({ tipo: 'error', texto: textos.errorOtrasApps })
    }
  }

  const topeAlcanzado = seleccion.length >= MAX_DESTINATARIOS
  const gruposElegidos = seleccion.filter((p) => p.esGrupo).length
  const estaElegida = (id) => seleccion.some((p) => p.id === id)
  const alternar = (persona) => {
    setError('')
    setSeleccion((actual) => {
      if (actual.some((p) => p.id === persona.id)) return actual.filter((p) => p.id !== persona.id)
      if (actual.length >= MAX_DESTINATARIOS) return actual
      if (persona.esGrupo && actual.filter((p) => p.esGrupo).length >= MAX_GRUPOS) return actual
      return [...actual, persona]
    })
  }

  const enviar = async () => {
    if (seleccion.length === 0 || enviando) return
    setEnviando(true)
    setError('')
    try {
      const ids = seleccion.filter((p) => !p.esGrupo).map((p) => p.id)
      const idsGrupos = seleccion.filter((p) => p.esGrupo).map((p) => p.id)
      const respuesta =
        idsGrupos.length > 0 ? await descripcion.enviar(ids, texto, idsGrupos) : await descripcion.enviar(ids, texto)
      const enviados = respuesta?.enviados ?? []
      const noEnviados = (respuesta?.noEnviados ?? []).length + (respuesta?.gruposNoEnviados ?? []).length
      if (enviados.length === 0) {
        setError(textos.ningunoEnviado)
        return
      }
      const primero = seleccion.find((p) => p.id === (enviados[0].usuarioId ?? enviados[0].conversacionId))
      const nombreUnico = primero?.esGrupo ? primero.nombre : primero?.nombre || primero?.username || ''
      const aviso =
        enviados.length === 1
          ? textos.enviadoA(nombreUnico)
          : idsGrupos.length > 0
            ? textos.enviadoAChats(enviados.length)
            : textos.enviadoAVarios(enviados.length)
      avisar({ tipo: 'exito', texto: noEnviados > 0 ? `${aviso}. ${textos.noSePudo(noEnviados)}` : aviso })
      onCerrar()
    } catch (fallo) {
      setError(fallo?.status === 404 ? copy.noDisponible : textoDeError(fallo, textos.errorEnviar))
    } finally {
      setEnviando(false)
    }
  }

  const gruposBuscados =
    encontrados === null ? [] : base.personas.filter((p) => p.esGrupo && normalizar(p.nombre).includes(normalizar(consulta.trim())))
  const personas = encontrados === null ? base.personas : [...gruposBuscados, ...encontrados]
  const sinAmigos = !base.cargando && !base.error && base.personas.length === 0 && encontrados === null
  const sinResultados = encontrados !== null && personas.length === 0 && !buscando
  const hayEnlaceVisible = !compartirNativo || fallaCopia

  const etiquetaCopiar = copiado ? textos.copiado : textos.copiar

  return (
    <HojaDialogo titulo={copy.titulo} onCerrar={onCerrar}>
      <div className="ui-compartir">
        {descripcion.fila}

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
              <input ref={campoEnlace} type="text" readOnly value={url} aria-label={copy.campoEnlace} onFocus={(e) => e.target.select()} />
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
                const bloqueada = !elegida && (topeAlcanzado || (persona.esGrupo && gruposElegidos >= MAX_GRUPOS))
                const nombre = persona.esGrupo ? persona.nombre : nombreVisible(persona)
                const marca = (
                  <span className="ui-compartir__marca" aria-hidden="true">
                    {elegida && <Icono nombre="check" />}
                  </span>
                )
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
                    {persona.esGrupo ? (
                      <div className="ui-fila-usuario">
                        <div className="ui-fila-usuario__id">
                          <AvataresApilados personas={persona.avatares} total={persona.total} nombre={nombre} />
                          <span className="ui-fila-usuario__textos">
                            <strong>{nombre}</strong>
                            <span>{textos.personasDelGrupo(persona.cantidad)}</span>
                          </span>
                        </div>
                        <div className="ui-fila-usuario__accion">{marca}</div>
                      </div>
                    ) : (
                      <FilaUsuario
                        nombre={nombre}
                        username={persona.username}
                        foto={urlFotoUsuario(persona)}
                        verificado={persona.verificado === true}
                        accion={marca}
                      />
                    )}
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
                {enviando ? textos.enviando : seleccion.length === 0 ? textos.enviar : gruposElegidos > 0 ? textos.enviarATodos(seleccion.length) : textos.enviarA(seleccion.length)}
              </Boton>
            </div>
          </>
        )}
      </div>
    </HojaDialogo>
  )
}

export default HojaCompartir
