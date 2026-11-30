import { useCallback } from 'react'
import { AsistenciaService } from '../../services/asistenciaService'
import { PerfilSeccionesService } from '../../services/perfilSeccionesService'
import { CATALOGO } from '../../utils/seccionesPerfil'
import { perfilSecciones, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Esqueleto from '../ui/Esqueleto'
import SeccionEventosPerfil from './SeccionEventosPerfil'
import SeccionFototeca from './SeccionFototeca'
import SeccionGeneros from './SeccionGeneros'
import SeccionLugaresPerfil from './SeccionLugaresPerfil'
import '../../css/paginas/perfil.css'

const TAMANIO_MAS = 10

/**
 * Cuerpo del perfil: renderiza, en el orden que dice el servidor, las secciones visibles (una sola petición, ver
 * `useSeccionesPerfil`). El servidor ya aplicó la privacidad; aquí solo se dibuja. Un 403 = "no comparte su
 * actividad". La Fototeca (solo propia) usa `tituloFototeca` y `onGuardarFototeca`; `duenio` (`{nombre, username, foto, verificado}`) es el chip del visor.
 */
function SeccionesPerfil({
  usuarioId,
  nombre,
  propia = false,
  secciones,
  cargando = false,
  error = null,
  prohibido = false,
  onReintentar,
  tituloFototeca,
  onGuardarFototeca,
  duenio = null,
  fotoInicial = null,
  albumInicial = null,
  comentarioInicial = null,
  onFotoInicialAbierta,
}) {
  const primerNombre = (nombre ?? '').split(' ')[0] || 'Esta persona'

  const actividad = useCallback(
    (tipo) => (pagina) => AsistenciaService.actividad(usuarioId, { tipo, page: pagina, size: TAMANIO_MAS }),
    [usuarioId]
  )
  const meGusta = useCallback(
    (pagina) => PerfilSeccionesService.salidasMeGustan(usuarioId, { page: pagina, size: TAMANIO_MAS }),
    [usuarioId]
  )
  const seguidos = useCallback(
    (pagina) => PerfilSeccionesService.lugaresSeguidos(usuarioId, { page: pagina, size: TAMANIO_MAS }),
    [usuarioId]
  )
  const cargarProximas = actividad('proximas')
  const cargarPasadas = actividad('pasadas')

  if (cargando) return <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando perfil…" />
  if (prohibido) return <p className="perfil-vacio">{perfilSecciones.sinActividad(primerNombre)}</p>
  if (error) {
    return (
      <Alerta variante="error" accion={onReintentar ? { texto: 'Reintentar', onClick: onReintentar } : undefined}>
        {textoDeError(error, perfilSecciones.errorCarga)}
      </Alerta>
    )
  }

  return (
    <>
      {secciones.map((s) => {
        const titulo = CATALOGO[s.tipo]?.titulo
        const vacio = perfilSecciones.vacio[s.tipo]
        switch (s.tipo) {
          case 'PROXIMAS':
            return <SeccionEventosPerfil key={s.tipo} titulo={titulo} items={s.eventos ?? []} hayMas={s.hayMas} propia={propia} vacio={vacio} cargarMas={cargarProximas} />
          case 'FUI':
            return <SeccionEventosPerfil key={s.tipo} titulo={titulo} items={s.eventos ?? []} hayMas={s.hayMas} propia={propia} vacio={vacio} cargarMas={cargarPasadas} icono="check" perfilBase={propia || !duenio?.username ? '/perfil' : `/perfil/${duenio.username}`} />
          case 'SALIDAS_ME_GUSTAN':
            return <SeccionEventosPerfil key={s.tipo} titulo={titulo} items={s.eventos ?? []} hayMas={s.hayMas} propia={propia} vacio={vacio} cargarMas={meGusta} icono="corazon" />
          case 'LUGARES_SEGUIDOS':
            return <SeccionLugaresPerfil key={s.tipo} titulo={titulo} lugares={s.lugares ?? []} hayMas={s.hayMas} propia={propia} vacio={vacio} cargarMas={seguidos} />
          case 'LUGARES_FRECUENTES':
            return <SeccionLugaresPerfil key={s.tipo} titulo={titulo} frecuentes={s.frecuentes ?? []} propia={propia} vacio={vacio} />
          case 'MIS_GENEROS':
            return <SeccionGeneros key={s.tipo} titulo={titulo} generos={s.generos} tiposLugar={s.tiposLugar} propia={propia} vacio={vacio} />
          case 'FOTOTECA':
            return (
              <SeccionFototeca
                key={s.tipo}
                titulo={propia ? (tituloFototeca ?? s.titulo ?? titulo) : (s.titulo ?? titulo)}
                onGuardar={onGuardarFototeca}
                propia={propia}
                usuarioId={usuarioId}
                albumesIniciales={s.albumes}
                hayMas={s.hayMas}
                duenio={duenio}
                fotoInicial={fotoInicial}
                albumInicial={albumInicial}
                comentarioInicial={comentarioInicial}
                onFotoInicialAbierta={onFotoInicialAbierta}
              />
            )
          default:
            return null
        }
      })}
    </>
  )
}

export default SeccionesPerfil
