import { useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { PersonalizacionService } from '../../services/personalizacionService'
import { senalesService } from '../../services/senalesService'

/**
 * Mantiene el servicio de señales alineado con la sesión: arranca sus temporizadores, le avisa si hay sesión y adopta
 * el estado de pausa del servidor. No dibuja nada. Va dentro de `AuthProvider`.
 */
function SincronizarSenales() {
  const { autenticado } = useAuth()

  useEffect(() => {
    senalesService.iniciar()
    return () => senalesService.detener()
  }, [])

  useEffect(() => {
    senalesService.configurar({ haySesion: Boolean(autenticado), pausada: false })
    if (!autenticado) return undefined
    const controlador = new AbortController()
    PersonalizacionService.obtener({ signal: controlador.signal })
      .then((datos) => {
        if (!controlador.signal.aborted) senalesService.configurar({ haySesion: true, pausada: Boolean(datos?.pausada) })
      })
      .catch(() => {}) // sin la pausa del servidor seguimos activos: el servidor la aplica igual
    return () => controlador.abort()
  }, [autenticado])

  return null
}

export default SincronizarSenales
