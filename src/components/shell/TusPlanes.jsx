import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { leer } from '../../services/carritoLocal'
import { obtenerEvento } from '../../services/eventosService'
import { AsistenciaService } from '../../services/asistenciaService'
import { esGerente } from '../../utils/roles'
import FilaAccion from '../ui/FilaAccion'
import { planesDesdeCarrito } from './planes'

/** Panel lateral "Tus planes": eventos del carrito local y a los que voy, o invitaciones a empezar. Se relee al cambiar de ruta. */
function TusPlanes() {
  const { usuario } = useAuth()
  const { pathname } = useLocation()
  const [planes, setPlanes] = useState([])

  useEffect(() => {
    let vigente = true
    if (!usuario) {
      setPlanes([])
      return undefined
    }
    const items = leer()
    const ids = [...new Set(items.map((i) => i.publicacionId))]
    const delCarrito = Promise.all(ids.map((id) => obtenerEvento(id).then((e) => [id, e]).catch(() => [id, null])))
    // Mis próximas asistencias (si falla, los planes siguen siendo los del carrito)
    const asistencias = AsistenciaService.actividad(usuario.id, { tipo: 'proximas', size: 10 })
      .then((pagina) => (pagina?.contenido ?? []).map((item) => item.publicacion))
      .catch(() => [])
    Promise.all([delCarrito, asistencias]).then(([pares, voy]) => {
      if (vigente) setPlanes(planesDesdeCarrito(items, Object.fromEntries(pares), new Date(), voy))
    })
    return () => {
      vigente = false
    }
  }, [usuario, pathname])

  return (
    <aside className="ui-panel ui-lateral" aria-label="Tus planes">
      <div className="ui-lateral__titulo">
        <h2>Tus planes</h2>
        {esGerente(usuario) && (
          <Link to="/crear-evento-boliche" className="ui-boton ui-boton--secundario ui-boton--chico">
            + Crear
          </Link>
        )}
      </div>

      {!usuario && <FilaAccion titulo="Iniciá sesión para guardar tus planes" texto="Así vas a ver acá tus próximas salidas." to="/login" />}

      {usuario &&
        planes.map((plan) => (
          <Link
            key={plan.id}
            to={`/evento/${plan.id}`}
            className={`ui-plan${plan.activo ? ' ui-plan--activo' : ''}`}
            aria-current={plan.activo ? 'true' : undefined}
          >
            <img src={plan.imagen} alt="" width="48" height="48" />
            <span>
              <strong>{plan.titulo}</strong>
              <span>{plan.etiqueta}</span>
            </span>
          </Link>
        ))}

      {usuario && planes.length === 0 && (
        <>
          <FilaAccion titulo="Armá tu primera salida" texto="Elegí un evento y sumá amigos." to="/buscar" />
          <FilaAccion titulo="Encontrá a tu gente" texto="Seguí a tus amigos y mirá a dónde van." to="/amigos" />
        </>
      )}
    </aside>
  )
}

export default TusPlanes
