import { UserService } from '../../services/UserService'
import { usePaginada } from '../../hooks/usePaginada'
import { textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Esqueleto from '../ui/Esqueleto'
import EstadoVacio from '../ui/EstadoVacio'
import PerfilBloqueado from '../ui/PerfilBloqueado'
import Icono from '../ui/Icono'
import { useConfirmar } from '../feedback/Confirmar'
import { useToast } from '../feedback/Toast'
import { nombreVisible } from '../../utils/usuarios'
import SeguirUsuario from './SeguirUsuario'
import TarjetaUsuario from './TarjetaUsuario'

const VACIOS = {
  seguidores: { propia: 'Todavía no tenés seguidores.', ajena: 'Aún no tiene seguidores.' },
  seguidos: { propia: 'Todavía no seguís a nadie.', ajena: 'Aún no sigue a nadie.' },
}

/**
 * Seguidores o seguidos de un usuario, paginados ("Ver más") desde el servidor. Cada fila trae su botón de
 * seguir (salvo uno mismo); en mis seguidores hay "Quitar" con confirmación. Un 403 (cuenta privada) muestra
 * el estado privado en vez de la lista.
 */
function ListaConexiones({ usuarioId, tipo = 'seguidores', usuarioActualId, propia = false }) {
  const confirmar = useConfirmar()
  const { avisar } = useToast()
  const { items, cargando, cargandoMas, error, hayMas, verMas, quitar, reintentar } = usePaginada(
    (pagina) => (tipo === 'seguidos' ? UserService.seguidos(usuarioId, pagina) : UserService.seguidores(usuarioId, pagina)),
    `${usuarioId}:${tipo}`
  )

  if (error?.status === 403) return <PerfilBloqueado />
  if (error) {
    return (
      <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
        {textoDeError(error, 'No pudimos cargar la lista.')}
      </Alerta>
    )
  }
  if (cargando) return <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />
  if (items.length === 0) {
    return <EstadoVacio icono="amigos" texto={VACIOS[tipo][propia ? 'propia' : 'ajena']} />
  }

  const quitarSeguidor = async (usuario) => {
    const nombre = nombreVisible(usuario)
    const acepto = await confirmar({
      titulo: `¿Quitar a ${nombre} de tus seguidores?`,
      mensaje: 'No le avisaremos. Dejará de seguirte.',
      textoConfirmar: 'Quitar',
      destructivo: true,
    })
    if (!acepto) return
    try {
      await UserService.quitarSeguidor(usuario.id)
      quitar((i) => i.id === usuario.id)
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos quitar al seguidor.') })
    }
  }

  return (
    <>
      <ul className="amigos-lista">
        {items.map((usuario) => (
          <li key={usuario.id}>
            <TarjetaUsuario
              usuario={usuario}
              accion={
                usuario.id === usuarioActualId ? null : propia && tipo === 'seguidores' ? (
                  <div className="ui-seguir-grupo">
                    <SeguirUsuario usuarioId={usuario.id} nombre={nombreVisible(usuario)} conMensaje />
                    <Boton
                      variante="secundario"
                      aria-label={`Quitar a ${nombreVisible(usuario)} de tus seguidores`}
                      onClick={() => quitarSeguidor(usuario)}
                    >
                      <Icono nombre="usuario-x" /> Quitar
                    </Boton>
                  </div>
                ) : (
                  <SeguirUsuario usuarioId={usuario.id} nombre={nombreVisible(usuario)} conMensaje />
                )
              }
            />
          </li>
        ))}
      </ul>
      {hayMas && (
        <Boton variante="secundario" onClick={verMas} disabled={cargandoMas} aria-busy={cargandoMas}>
          Ver más
        </Boton>
      )}
    </>
  )
}

export default ListaConexiones
