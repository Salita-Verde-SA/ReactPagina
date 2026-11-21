import { UserService } from '../../services/UserService'
import { usePaginada } from '../../hooks/usePaginada'
import { textoDeError } from '../../utils/textos'
import { nombreVisible } from '../../utils/usuarios'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Esqueleto from '../ui/Esqueleto'
import SeccionCabecera from '../ui/SeccionCabecera'
import { useToast } from '../feedback/Toast'
import TarjetaUsuario from './TarjetaUsuario'

/** Cuentas que bloqueé, con "Desbloquear". Desbloquear no restaura seguimientos ni solicitudes. */
function CuentasBloqueadas() {
  const { avisar } = useToast()
  const { items, cargando, cargandoMas, error, hayMas, verMas, quitar, reintentar } = usePaginada(
    (pagina) => UserService.bloqueados(pagina),
    'bloqueados'
  )

  const desbloquear = async (usuario) => {
    try {
      await UserService.desbloquear(usuario.id)
      quitar((u) => u.id === usuario.id)
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos desbloquear la cuenta.') })
    }
  }

  const cuerpo = () => {
    if (error) {
      return (
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
          {textoDeError(error, 'No pudimos cargar las cuentas bloqueadas.')}
        </Alerta>
      )
    }
    if (cargando) return <Esqueleto variante="fila" lineas={2} etiqueta="Cargando…" />
    if (items.length === 0) return <p className="perfil-vacio">No bloqueaste a nadie.</p>
    return (
      <>
        <ul className="amigos-lista">
          {items.map((usuario) => (
            <li key={usuario.id}>
              <TarjetaUsuario
                usuario={usuario}
                to={undefined}
                accion={
                  <Boton variante="secundario" aria-label={`Desbloquear a ${nombreVisible(usuario)}`} onClick={() => desbloquear(usuario)}>
                    Desbloquear
                  </Boton>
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

  return (
    <section className="ajustes-grupo" aria-labelledby="priv-bloqueados">
      <SeccionCabecera
        id="priv-bloqueados"
        titulo="Cuentas bloqueadas"
        subtitulo="No pueden verte ni vos a ellas. Desbloquear no restaura los seguimientos."
      />
      {cuerpo()}
    </section>
  )
}

export default CuentasBloqueadas
