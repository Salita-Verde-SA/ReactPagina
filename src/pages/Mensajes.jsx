import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAnchoMinimo } from '../hooks/useAnchoMinimo'
import { useConversaciones } from '../hooks/useConversaciones'
import { chatService } from '../services/chatService'
import { BREAKPOINTS } from '../utils/breakpoints'
import { textoDeError } from '../utils/textos'
import HiloMensajes from '../components/chat/HiloMensajes'
import ListaConversaciones from '../components/chat/ListaConversaciones'
import Alerta from '../components/ui/Alerta'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Esqueleto from '../components/ui/Esqueleto'
import EstadoVacio from '../components/ui/EstadoVacio'
import '../css/paginas/chat.css'

/** La conversación abierta (tarjeta del otro y estado), pedida al servidor: sirve también al llegar por un enlace directo. */
function useConversacion(id) {
  const [estado, setEstado] = useState({ id: null, conversacion: null, error: null })
  useEffect(() => {
    if (!id) return undefined
    const control = new AbortController()
    chatService
      .obtener(id, { signal: control.signal })
      .then((conversacion) => !control.signal.aborted && setEstado({ id, conversacion, error: null }))
      .catch((error) => !control.signal.aborted && setEstado({ id, conversacion: null, error }))
    return () => control.abort()
  }, [id])
  return estado.id === id ? estado : { id, conversacion: null, error: null }
}

function Mensajes() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const dosPaneles = useAnchoMinimo(BREAKPOINTS.md)
  const { conversaciones, cargando, error, reintentar } = useConversaciones(true)
  const abierta = useConversacion(id)

  const lista = cargando ? (
    <Esqueleto variante="fila" lineas={4} etiqueta="Cargando conversaciones…" />
  ) : error ? (
    <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
      {textoDeError(error, 'No pudimos cargar tus conversaciones.')}
    </Alerta>
  ) : conversaciones.length === 0 ? (
    <EstadoVacio icono="enviar" texto="Todavía no tenés conversaciones. Escribile a un amigo desde su perfil." />
  ) : (
    <ListaConversaciones conversaciones={conversaciones} usuarioId={usuario?.id} activaId={id} />
  )

  let hilo = null
  if (id) {
    if (abierta.error) {
      hilo = (
        <div className="chat-hilo chat-hilo--aviso">
          <p className="chat-hilo__aviso">Esta conversación no está disponible.</p>
          <Link to="/mensajes" className="ui-boton ui-boton--secundario">
            Volver a mensajes
          </Link>
        </div>
      )
    } else if (abierta.conversacion) {
      hilo = <HiloMensajes key={id} conversacion={abierta.conversacion} usuarioId={usuario?.id} conVolver={!dosPaneles} />
    } else {
      hilo = <Esqueleto variante="fila" lineas={3} etiqueta="Cargando conversación…" />
    }
  } else if (dosPaneles) {
    hilo = <p className="chat-hilo__aviso chat-hilo__aviso--centro">Elegí una conversación para ver los mensajes.</p>
  }

  // Móvil: o la lista o el hilo. Escritorio y tablet: los dos paneles.
  if (!dosPaneles) {
    return id ? (
      <div className="chat-pagina chat-pagina--hilo">
        <h1 className="solo-lectores">Mensajes</h1>
        {hilo}
      </div>
    ) : (
      <div className="ui-pagina">
        <CabeceraPagina titulo="Mensajes" />
        {lista}
      </div>
    )
  }
  return (
    <div className="chat-pagina chat-pagina--paneles">
      <aside className="chat-pagina__lista" aria-label="Conversaciones">
        <h1>Mensajes</h1>
        {lista}
      </aside>
      <div className="chat-pagina__hilo">{hilo}</div>
    </div>
  )
}

export default Mensajes
