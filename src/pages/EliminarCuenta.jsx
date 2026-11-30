import { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ModalContext } from '../context/ModalContext'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Campo from '../components/ui/Campo'
import Boton from '../components/ui/Boton'
import Spinner from '../components/ui/Spinner'
import Alerta from '../components/ui/Alerta'
import Icono from '../components/ui/Icono'
import '../css/paginas/configuracion.css'
import { TEXTOS } from '../utils/textos';

const PALABRA_CLAVE = 'dar de baja'

function EliminarCuenta() {
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const { showModal } = useContext(ModalContext)
  const { deshabilitarCuenta } = useAuth()
  const navigate = useNavigate()

  const handleDarDeBaja = async () => {
    if (confirmacion.trim().toLowerCase() !== PALABRA_CLAVE) {
      setError(`Escribí "${PALABRA_CLAVE}" en el campo para confirmar.`)
      return
    }
    setError('')
    setCargando(true)

    try {
      const resultado = await deshabilitarCuenta()
      if (resultado.exito) {
        showModal(
          'Cuenta deshabilitada',
          'Tu cuenta ha sido dada de baja. Para reactivarla, contactá a rumbleempresa@gmail.com',
          'success',
          () => navigate('/login')
        )
      } else {
        showModal(TEXTOS.errorTitulo, resultado.mensaje, 'error')
      }
    } catch {
      showModal(TEXTOS.errorTitulo, 'Ocurrió un error al procesar tu solicitud', 'error')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina titulo="Dar de baja mi cuenta" volverA="/configuracion" volverTexto="Volver a configuración" />

      <Alerta variante="advertencia" titulo="Atención">
        Esta acción deshabilitará tu cuenta temporalmente. No vas a poder iniciar sesión hasta que contactes a nuestro
        equipo de soporte en rumbleempresa@gmail.com para reactivarla. Tu perfil, historial de compras y entradas
        guardadas se mantienen, pero tu cuenta no será accesible.
      </Alerta>

      <div className="ui-formulario">
        <Campo
          etiqueta={`Para confirmar, escribí "${PALABRA_CLAVE}"`}
          id="confirmacion"
          value={confirmacion}
          onChange={(e) => setConfirmacion(e.target.value)}
          placeholder={PALABRA_CLAVE}
          error={error}
          disabled={cargando}
        />
        <Boton variante="peligro" onClick={handleDarDeBaja} disabled={cargando} aria-busy={cargando || undefined}>
          {cargando && <Spinner decorativo tamanio="sm" />}
          {cargando ? 'Procesando…' : 'Dar de baja mi cuenta'}
        </Boton>
      </div>
    </div>
  )
}

export default EliminarCuenta
