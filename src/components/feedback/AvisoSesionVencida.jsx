import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { TEXTOS } from '../../utils/textos'
import { useToast } from './Toast'

/**
 * Sin interfaz propia: cuando una sesión iniciada se vence (`sesionVencida` en AuthContext) muestra un aviso con
 * el copy del producto y la acción "Iniciar sesión" hacia `/login?redirect=<ruta actual>`. Va dentro del Toast y del Router.
 */
function AvisoSesionVencida() {
  const { sesionVencida, reconocerSesionVencida } = useAuth()
  const { avisar } = useToast()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  useEffect(() => {
    if (!sesionVencida) return
    // Las guardas ya pueden haber llevado a /login?redirect=...: ahí se conserva ese redirect en vez de anidarlo
    const aLogin = pathname === '/login' ? `/login${search}` : `/login?redirect=${encodeURIComponent(pathname + search)}`
    avisar({
      tipo: 'aviso',
      texto: TEXTOS.sesionVencida.texto,
      duracion: 10000,
      accion: { texto: TEXTOS.sesionVencida.accion, onClick: () => navigate(aLogin) },
    })
    reconocerSesionVencida()
    // pathname/search se leen al momento de vencer; no deben re-disparar el aviso
  }, [sesionVencida]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

export default AvisoSesionVencida
