import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { chatService } from '../../services/chatService'
import { textoDeError } from '../../utils/textos'
import Boton from '../ui/Boton'
import Icono from '../ui/Icono'
import { useToast } from '../feedback/Toast'

/** "Mensaje": obtiene o crea la conversación con un amigo y abre el hilo. Solo debe mostrarse con relación mutua. */
function BotonMensaje({ usuarioId, nombre }) {
  const navegar = useNavigate()
  const { avisar } = useToast()
  const enVuelo = useRef(false)

  const abrir = async () => {
    if (enVuelo.current) return
    enVuelo.current = true
    try {
      const conversacion = await chatService.iniciar(usuarioId)
      navegar(`/mensajes/${conversacion.id}`)
    } catch (error) {
      avisar({ tipo: 'error', texto: textoDeError(error, 'No pudimos abrir la conversación.') })
      enVuelo.current = false
    }
  }

  return (
    <Boton variante="secundario" aria-label={`Enviar mensaje a ${nombre}`} onClick={abrir}>
      <Icono nombre="enviar" /> Mensaje
    </Boton>
  )
}

export default BotonMensaje
