import { useState, useContext } from 'react'
import { useAuth } from '../context/AuthContext'
import { ModalContext } from '../context/ModalContext'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import CampoContrasena from '../components/ui/CampoContrasena'
import Boton from '../components/ui/Boton'
import Spinner from '../components/ui/Spinner'
import '../css/paginas/configuracion.css'

/** Validaciones del formulario: devuelve los errores por campo (vacío = válido). */
function validar({ actual, nueva, confirmar }) {
  const errores = {}
  if (!actual) errores.actual = 'Ingresá tu contraseña actual.'
  if (!nueva) errores.nueva = 'Ingresá la nueva contraseña.'
  else if (nueva.length < 8) errores.nueva = 'La nueva contraseña debe tener al menos 8 caracteres.'
  else if (nueva === actual) errores.nueva = 'La nueva contraseña no puede ser igual a la actual.'
  if (!confirmar) errores.confirmar = 'Confirmá la nueva contraseña.'
  else if (nueva !== confirmar) errores.confirmar = 'La nueva contraseña y la confirmación no coinciden.'
  return errores
}

function CambiarContrasena() {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [errores, setErrores] = useState({})
  const [cargando, setCargando] = useState(false)
  const { showModal } = useContext(ModalContext)
  const { cambiarContrasena } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    const encontrados = validar({ actual, nueva, confirmar })
    setErrores(encontrados)
    if (Object.keys(encontrados).length > 0) return

    setCargando(true)
    try {
      const resultado = await cambiarContrasena(actual, nueva)
      if (resultado.exito) {
        showModal('Contraseña actualizada', resultado.mensaje, 'success')
        setActual('')
        setNueva('')
        setConfirmar('')
      } else {
        showModal('No se pudo actualizar', resultado.mensaje, 'error')
      }
    } catch {
      showModal('No se pudo actualizar', 'Ocurrió un error al intentar cambiar la contraseña. Probá de nuevo.', 'error')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina
        titulo="Cambiar contraseña"
        subtitulo="Elegí una contraseña de al menos 8 caracteres."
        volverA="/configuracion"
        volverTexto="Volver a Configuración"
      />

      <form onSubmit={handleSubmit} className="ui-formulario" noValidate>
        <CampoContrasena
          etiqueta="Contraseña actual"
          autoComplete="current-password"
          value={actual}
          onChange={(e) => setActual(e.target.value)}
          error={errores.actual}
          disabled={cargando}
        />
        <CampoContrasena
          etiqueta="Nueva contraseña"
          autoComplete="new-password"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
          error={errores.nueva}
          disabled={cargando}
        />
        <CampoContrasena
          etiqueta="Confirmar nueva contraseña"
          autoComplete="new-password"
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
          error={errores.confirmar}
          disabled={cargando}
        />
        <Boton variante="primario" type="submit" disabled={cargando} aria-busy={cargando || undefined}>
          {cargando && <Spinner decorativo tamanio="sm" />}
          {cargando ? 'Actualizando…' : 'Actualizar contraseña'}
        </Boton>
      </form>
    </div>
  )
}

export default CambiarContrasena
