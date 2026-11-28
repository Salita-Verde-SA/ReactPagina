import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEscribiendoLista } from '../../hooks/useEscribiendoLista'
import { chatService } from '../../services/chatService'
import { normalizar } from '../../utils/desplegable'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { chatGrupos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Avatar from '../ui/Avatar'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import Icono from '../ui/Icono'
import NombreUsuario from '../ui/NombreUsuario'
import HojaNuevoGrupo from './HojaNuevoGrupo'
import ListaConversaciones from './ListaConversaciones'
import '../../css/paginas/chat.css'

const RETARDO_MS = 250

/**
 * Panel de conversaciones: cabecera "Mensajes" con lupa que se expande en un campo en línea (Esc o × la
 * colapsan). Al escribir filtra las conversaciones (por nombre o usuario, sin acentos) y, con 250 ms de retardo y
 * aborto de la consulta anterior, muestra "Amigos" con quienes se puede escribir; elegir uno crea/abre la
 * conversación y navega. Teclado: Flecha abajo desde el campo pasa al primer resultado; el resto es orden natural de foco.
 */
function PanelConversaciones({ conversaciones, cargando, error, reintentar, usuarioId, activaId }) {
  const navegar = useNavigate()
  // El panel solo se monta con la lista visible: en móvil con un hilo abierto no se sondea
  const escribiendo = useEscribiendoLista()
  const idResultados = useId()
  const [abierta, setAbierta] = useState(false)
  const [consulta, setConsulta] = useState('')
  const [amigos, setAmigos] = useState({ q: '', lista: [], listo: false })
  const [errorAbrir, setErrorAbrir] = useState(null)
  const [nuevoGrupo, setNuevoGrupo] = useState(false)
  const botonGrupo = useRef(null)
  const lupa = useRef(null)
  const campo = useRef(null)
  const resultados = useRef(null)
  const q = consulta.trim()

  useEffect(() => {
    if (abierta) campo.current?.focus()
  }, [abierta])

  useEffect(() => {
    if (!q) return undefined
    const control = new AbortController()
    const temporizador = setTimeout(() => {
      chatService
        .candidatos(q, { signal: control.signal })
        .then((pagina) => !control.signal.aborted && setAmigos({ q, lista: pagina?.contenido ?? [], listo: true }))
        .catch(() => !control.signal.aborted && setAmigos({ q, lista: [], listo: true }))
    }, RETARDO_MS)
    return () => {
      clearTimeout(temporizador)
      control.abort()
    }
  }, [q])

  const filtradas = useMemo(() => {
    const buscado = normalizar(q)
    if (!buscado) return conversaciones
    return conversaciones.filter((c) =>
      normalizar(c.tipo === 'GRUPO' ? c.grupo.nombre : `${nombreVisible(c.usuario)} ${c.usuario.username}`).includes(buscado)
    )
  }, [conversaciones, q])

  const idsConConversacion = useMemo(() => new Set(filtradas.filter((c) => c.usuario).map((c) => c.usuario.id)), [filtradas])
  const amigosNuevos = amigos.q === q ? amigos.lista.filter((a) => !idsConConversacion.has(a.id)) : []
  const amigosListos = amigos.q === q && amigos.listo

  const colapsar = (devolverFoco = true) => {
    setAbierta(false)
    setConsulta('')
    setErrorAbrir(null)
    if (devolverFoco) setTimeout(() => lupa.current?.focus(), 0)
  }

  const abrirConAmigo = async (amigo) => {
    setErrorAbrir(null)
    try {
      const conversacion = await chatService.iniciar(amigo.id)
      colapsar(false)
      navegar(`/mensajes/${conversacion.id}`)
    } catch (e) {
      setErrorAbrir(textoDeError(e, 'No pudimos abrir la conversación.'))
    }
  }

  const alTeclearCampo = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      colapsar()
    } else if (e.key === 'ArrowDown') {
      const primero = resultados.current?.querySelector('a, button')
      if (primero) {
        e.preventDefault()
        primero.focus()
      }
    }
  }

  let contenido
  if (q) {
    contenido = (
      <div ref={resultados} id={idResultados} className="chat-resultados">
        {filtradas.length > 0 && <ListaConversaciones conversaciones={filtradas} usuarioId={usuarioId} activaId={activaId} escribiendo={escribiendo} />}
        {errorAbrir && <Alerta variante="error">{errorAbrir}</Alerta>}
        {amigosNuevos.length > 0 && (
          <section aria-labelledby={`${idResultados}-amigos`}>
            <h2 id={`${idResultados}-amigos`} className="chat-resultados__titulo">
              Amigos
            </h2>
            <ul className="chat-lista">
              {amigosNuevos.map((a) => {
                const nombre = nombreVisible(a)
                return (
                  <li key={a.id}>
                    <button type="button" className="chat-lista__fila chat-lista__fila--boton" onClick={() => abrirConAmigo(a)}>
                      <Avatar src={urlFotoUsuario(a)} nombre={nombre} estado={a.estadoActividad} />
                      <span className="chat-lista__textos">
                        <span className="chat-lista__nombre">{nombre}</span>
                        <span className="chat-lista__previa">
                          <NombreUsuario verificado={a.verificado === true}>@{a.username}</NombreUsuario>
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        {amigosListos && amigosNuevos.length === 0 && filtradas.length === 0 && (
          <p className="chat-hilo__aviso">No encontramos amigos con ese nombre.</p>
        )}
      </div>
    )
  } else if (cargando) {
    contenido = <Esqueleto variante="fila" lineas={4} etiqueta="Cargando conversaciones…" />
  } else if (error) {
    contenido = (
      <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
        {textoDeError(error, 'No pudimos cargar tus conversaciones.')}
      </Alerta>
    )
  } else if (conversaciones.length === 0) {
    contenido = <EstadoVacio icono="enviar" texto="Todavía no tenés conversaciones. Escribile a un amigo desde su perfil." />
  } else {
    contenido = <ListaConversaciones conversaciones={conversaciones} usuarioId={usuarioId} activaId={activaId} escribiendo={escribiendo} />
  }

  return (
    <>
      <div className="chat-panel__cabecera">
        <h1 className={abierta ? 'solo-lectores' : undefined}>Mensajes</h1>
        {!abierta && (
          <button
            ref={botonGrupo}
            type="button"
            className="ui-buscador__enviar chat-panel__boton chat-panel__boton--grupo"
            aria-label={chatGrupos.nuevoGrupo}
            onClick={() => setNuevoGrupo(true)}
          >
            <Icono nombre="amigos" />
          </button>
        )}
        {abierta ? (
          <div className="ui-buscador chat-panel__buscador">
            <input
              ref={campo}
              type="search"
              className="chat-panel__campo"
              aria-label="Buscar en mensajes"
              placeholder="Buscar en mensajes"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value.slice(0, 50))}
              onKeyDown={alTeclearCampo}
              autoComplete="off"
              enterKeyHint="search"
            />
            <button type="button" className="ui-buscador__enviar chat-panel__boton" aria-label="Cerrar búsqueda" onClick={() => colapsar()}>
              <Icono nombre="cerrar" />
            </button>
          </div>
        ) : (
          <button
            ref={lupa}
            type="button"
            className="ui-buscador__enviar chat-panel__boton"
            aria-label="Buscar en mensajes"
            aria-expanded="false"
            onClick={() => setAbierta(true)}
          >
            <Icono nombre="buscar" />
          </button>
        )}
      </div>
      {contenido}
      {nuevoGrupo && (
        <HojaNuevoGrupo
          onCerrar={() => {
            setNuevoGrupo(false)
            setTimeout(() => botonGrupo.current?.focus(), 0)
          }}
        />
      )}
    </>
  )
}

export default PanelConversaciones
