import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useMeGusta } from '../../hooks/useMeGusta'
import { textoDeError } from '../../utils/textos'
import { useToast } from '../feedback/Toast'
import Icono from '../ui/Icono'
import '../../css/ui/social.css'

/**
 * Corazón de un evento con conteo (optimista con reversión). Sin sesión lleva a iniciar sesión. `ancho` agrega la
 * leyenda "Me gusta" / "Te gusta" y ocupa todo el ancho de su columna (par con "Compartir" en el detalle).
 */
function BotonMeGusta({ evento, ancho = false }) {
  const { autenticado } = useAuth()
  const navigate = useNavigate()
  const { avisar } = useToast()
  const { meGusta, likes, listo, alternar } = useMeGusta(evento.id, {
    activo: autenticado,
    likesIniciales: evento.likes ?? 0,
    onError: (error) => avisar({ tipo: 'error', texto: textoDeError(error, 'No pudimos guardar tu me gusta.') }),
  })

  const alPulsar = () => {
    if (!autenticado) {
      navigate(`/login?redirect=/evento/${evento.id}`)
      return
    }
    alternar()
  }

  return (
    <button
      type="button"
      className={`ui-me-gusta${meGusta ? ' ui-me-gusta--activo' : ''}${ancho ? ' ui-me-gusta--ancho' : ''}`}
      aria-pressed={meGusta}
      aria-label={meGusta ? 'Me gusta (quitar)' : 'Me gusta'}
      onClick={alPulsar}
      disabled={autenticado && !listo}
    >
      <Icono nombre="corazon" />
      {ancho && <span>{meGusta ? 'Te gusta' : 'Me gusta'}</span>}
      <span className={ancho ? 'ui-me-gusta__conteo' : undefined}>{likes}</span>
    </button>
  )
}

export default BotonMeGusta
