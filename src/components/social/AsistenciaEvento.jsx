import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useAsistencia } from '../../hooks/useAsistencia'
import { textoDeError } from '../../utils/textos'
import { useToast } from '../feedback/Toast'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Switch from '../ui/Switch'
import '../../css/ui/social.css'

/**
 * "Asistiré" del detalle de un evento: botón que alterna Asistiré / Vas ✓ (optimista, con reversión) y, cuando voy,
 * un menú con "Ocultar de mi actividad" (esa asistencia no la ven los demás). Sin sesión lleva a iniciar sesión.
 */
function AsistenciaEvento({ evento }) {
  const { autenticado } = useAuth()
  const navigate = useNavigate()
  const { avisar } = useToast()
  const [menuAbierto, setMenuAbierto] = useState(false)

  const asistencia = useAsistencia(evento.id, {
    activo: autenticado,
    onError: (error, accion) =>
      avisar({
        tipo: 'error',
        texto: textoDeError(
          error,
          accion === 'ocultar' ? 'No pudimos cambiar la privacidad de este plan.' : 'No pudimos guardar tu asistencia.'
        ),
      }),
  })

  const alternar = async () => {
    if (!autenticado) {
      navigate(`/login?redirect=/evento/${evento.id}`)
      return
    }
    const iba = asistencia.voy
    const resultado = await asistencia.alternar()
    if (resultado) {
      setMenuAbierto(false)
      avisar({ tipo: 'exito', texto: iba ? 'Quitamos tu asistencia.' : 'Listo, vas a este evento.' })
    }
  }

  const cambiarOculta = async (oculta) => {
    const resultado = await asistencia.cambiarOculta(oculta)
    if (resultado) {
      avisar({
        tipo: 'exito',
        texto: oculta ? 'Este plan no aparece en tu actividad.' : 'Este plan vuelve a aparecer en tu actividad.',
      })
    }
  }

  return (
    <div className="ui-asistencia">
      <Boton
        variante={asistencia.voy ? 'secundario' : 'primario'}
        presionado={asistencia.voy}
        onClick={alternar}
        disabled={autenticado && !asistencia.listo}
      >
        {asistencia.voy ? 'Vas ✓' : 'Asistiré'}
      </Boton>

      {asistencia.voy && (
        <div className="perfil-menu">
          <BotonCircular
            etiqueta="Opciones de asistencia"
            icono="mas-opciones"
            tamanio="sm"
            aria-haspopup="true"
            aria-expanded={menuAbierto}
            onClick={() => setMenuAbierto((abierto) => !abierto)}
          />
          {menuAbierto && (
            <div role="group" aria-label="Opciones de asistencia" className="perfil-menu__lista ui-vidrio-menu ui-asistencia__menu">
              <div className="ui-asistencia__fila">
                <span id={`oculta-${evento.id}`}>Ocultar de mi actividad</span>
                <Switch
                  etiqueta="Ocultar de mi actividad"
                  marcado={asistencia.oculta}
                  onCambio={cambiarOculta}
                  disabled={asistencia.cargando}
                />
              </div>
              <p className="ui-asistencia__nota">Tus amigos no van a ver que vas a este evento.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default AsistenciaEvento
