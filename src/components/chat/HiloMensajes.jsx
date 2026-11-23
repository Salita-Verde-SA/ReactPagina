import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMensajes } from '../../hooks/useMensajes'
import { usePulsacionLarga } from '../../hooks/usePulsacionLarga'
import { puedeEliminarParaTodos } from '../../utils/borradoMensajes'
import { agruparPorDia, horaMensaje } from '../../utils/chat'
import { nombreVisible, urlFotoUsuario } from '../../utils/usuarios'
import { chatBorrado, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Avatar from '../ui/Avatar'
import Esqueleto from '../ui/Esqueleto'
import Icono from '../ui/Icono'
import NombreUsuario from '../ui/NombreUsuario'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import Compositor from './Compositor'
import MenuMensaje from './MenuMensaje'
import TarjetaEventoChat from './TarjetaEventoChat'
import '../../css/paginas/chat.css'

/**
 * Un mensaje: SIEMPRE como nodo de texto (React lo escapa); sin enlaces automáticos. Una lápida (eliminado para todos)
 * muestra "Eliminaste este mensaje" al autor y "Se eliminó este mensaje" al otro, sin el texto original. El menú de
 * acciones se abre con el botón "Más opciones" o con pulsación larga táctil.
 */
function Burbuja({ mensaje, propia, visto, usuarioId, ahoraServidor, onEliminar }) {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const ancla = useRef(null)
  const pulsacion = usePulsacionLarga(() => setMenuAbierto(true))
  const lapida = mensaje.eliminado === true
  const esEvento = !lapida && mensaje.tipo === 'EVENTO'
  const textos = chatBorrado
  const clases = ['chat-burbuja', propia ? 'chat-burbuja--mia' : 'chat-burbuja--ajena']
  if (lapida) clases.push('chat-burbuja--lapida')
  if (esEvento) clases.push('chat-burbuja--evento')
  if (menuAbierto) clases.push('chat-burbuja--menu')
  return (
    <div ref={ancla} className={clases.join(' ')} {...pulsacion}>
      {lapida ? (
        <p className="chat-burbuja__texto chat-burbuja__texto--lapida">
          <Icono nombre="bloquear" />
          {propia ? textos.lapidaPropia : textos.lapidaOtro}
        </p>
      ) : esEvento ? (
        <TarjetaEventoChat evento={mensaje.evento ?? null} texto={mensaje.texto} propia={propia} />
      ) : (
        <p className="chat-burbuja__texto">{mensaje.texto}</p>
      )}
      <span className="chat-burbuja__meta">
        <time dateTime={mensaje.creado}>{horaMensaje(mensaje.creado)}</time>
        {visto && !lapida && <span className="chat-burbuja__visto">Visto</span>}
      </span>
      <MenuMensaje
        abierto={menuAbierto}
        onCambiarAbierto={setMenuAbierto}
        anclaRef={ancla}
        propio={propia}
        puedeParaTodos={puedeEliminarParaTodos(mensaje, usuarioId, ahoraServidor())}
        onElegir={(alcance) => onEliminar(mensaje, alcance)}
      />
    </div>
  )
}

/**
 * Hilo de una conversación: cabecera, mensajes con separadores de día, "Visto" bajo mi último mensaje leído y
 * compositor (o aviso si la conversación es de solo lectura). El polling vive en `useMensajes`.
 */
function HiloMensajes({ conversacion, usuarioId, conVolver = false }) {
  const { avisar } = useToast()
  const confirmar = useConfirmar()
  const navegar = useNavigate()
  const { mensajes, hayMas, vistoHastaId, soloLectura: soloLecturaHilo, cargando, error, reintentar, cargarAnteriores, enviar, eliminar: eliminarMensaje, ahoraServidor, otroEscribiendo, avisarEscribiendo } =
    useMensajes(conversacion.id, usuarioId)
  const soloLectura = cargando ? conversacion.soloLectura : soloLecturaHilo
  const nombre = nombreVisible(conversacion.usuario)
  const grupos = useMemo(() => agruparPorDia(mensajes), [mensajes])
  const ultimoPropio = [...mensajes].reverse().find((m) => m.autorId === usuarioId)
  const visto = Boolean(ultimoPropio && vistoHastaId && ultimoPropio.id <= vistoHastaId)

  // Escritorio: Escape cierra la conversación salvo que se esté escribiendo un mensaje en el compositor
  useEffect(() => {
    if (conVolver) return undefined
    const alTeclear = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const destino = e.target
      if (destino instanceof HTMLTextAreaElement && destino.value.trim()) return
      navegar('/mensajes')
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [conVolver, navegar])

  const scroll = useRef(null)
  const pegado = useRef(true)
  const marca = useRef({ primero: null, ultimo: null, alto: 0 })
  useLayoutEffect(() => {
    const el = scroll.current
    if (!el) return
    const primero = mensajes[0]?.id ?? null
    const ultimo = mensajes.at(-1)?.id ?? null
    const previa = marca.current
    if (previa.primero && primero !== previa.primero && ultimo === previa.ultimo) {
      el.scrollTop += el.scrollHeight - previa.alto // se antepusieron mensajes: no saltar
    } else if (pegado.current) {
      el.scrollTop = el.scrollHeight
    }
    marca.current = { primero, ultimo, alto: el.scrollHeight }
  }, [mensajes, cargando, otroEscribiendo])

  const alDesplazar = (e) => {
    const el = e.currentTarget
    pegado.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  const eliminar = async (mensaje, alcance) => {
    const textos = chatBorrado
    const paraTodos = alcance === 'todos'
    const confirmado = await confirmar({
      titulo: paraTodos ? textos.confirmarTodosTitulo : textos.confirmarMiTitulo,
      mensaje: (paraTodos ? textos.confirmarTodosMensaje : textos.confirmarMiMensaje).replace('{nombre}', conversacion.usuario.nombre || nombre),
      textoConfirmar: 'Eliminar',
      destructivo: true,
    })
    if (!confirmado) return
    try {
      await eliminarMensaje(mensaje, alcance)
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, textos.errorEliminar) })
    }
  }

  const alErrorEnviar = (e) => avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos enviar el mensaje. Probá de nuevo.') })

  let cuerpo
  if (error) {
    cuerpo =
      error.status === 404 ? (
        <p className="chat-hilo__aviso">Esta conversación no está disponible.</p>
      ) : (
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
          {textoDeError(error, 'No pudimos cargar los mensajes.')}
        </Alerta>
      )
  } else if (cargando) {
    cuerpo = <Esqueleto variante="fila" lineas={3} etiqueta="Cargando mensajes…" />
  } else if (mensajes.length === 0) {
    cuerpo = <p className="chat-hilo__aviso">Todavía no hay mensajes. Saludá a {nombre}.</p>
  } else {
    cuerpo = (
      <div className="chat-hilo__pila">
        {hayMas && (
          <button type="button" className="ui-boton ui-boton--fantasma chat-hilo__anteriores" onClick={cargarAnteriores}>
            Ver mensajes anteriores
          </button>
        )}
        {grupos.map((g) => (
          <div key={g.clave} className="chat-dia">
            <p className="chat-dia__etiqueta">{g.etiqueta}</p>
            {g.mensajes.map((m) => (
              <Burbuja
                key={m.id}
                mensaje={m}
                propia={m.autorId === usuarioId}
                visto={visto && m.id === ultimoPropio.id}
                usuarioId={usuarioId}
                ahoraServidor={ahoraServidor}
                onEliminar={eliminar}
              />
            ))}
          </div>
        ))}
        {otroEscribiendo && !soloLectura && (
          <div className="chat-burbuja chat-burbuja--ajena chat-escribiendo" data-testid="escribiendo" aria-hidden="true">
            <span className="chat-escribiendo__punto" />
            <span className="chat-escribiendo__punto" />
            <span className="chat-escribiendo__punto" />
            <span className="chat-escribiendo__texto">escribiendo…</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <section className="chat-hilo" aria-label={`Conversación con ${nombre}`}>
      <header className="chat-hilo__cabecera">
        {conVolver && (
          <Link to="/mensajes" className="chat-cierre" aria-label="Volver a mensajes">
            <Icono nombre="chevron-izq" />
          </Link>
        )}
        <Link to={`/perfil/${conversacion.usuario.username}`} className="chat-hilo__persona">
          <Avatar src={urlFotoUsuario(conversacion.usuario)} nombre={nombre} tamanio="sm" estado={conversacion.usuario.estadoActividad} />
          <NombreUsuario verificado={conversacion.usuario.verificado === true} tamanio="md">
            {nombre}
          </NombreUsuario>
        </Link>
        {!conVolver && (
          <button type="button" className="chat-cierre chat-cierre--der" aria-label="Cerrar conversación" onClick={() => navegar('/mensajes')}>
            <Icono nombre="cerrar" />
          </button>
        )}
      </header>
      <div ref={scroll} className="chat-hilo__mensajes" role="log" aria-label="Mensajes" onScroll={alDesplazar}>
        {cuerpo}
      </div>
      <p role="status" aria-live="polite" className="solo-lectores">
        {otroEscribiendo && !soloLectura ? `${nombre} está escribiendo` : ''}
      </p>
      {!error &&
        (soloLectura ? (
          <p className="chat-hilo__solo-lectura">Solo podés escribirle a tus amigos.</p>
        ) : (
          <Compositor onEnviar={enviar} onError={alErrorEnviar} onEscribiendo={avisarEscribiendo} />
        ))}
    </section>
  )
}

export default HiloMensajes
