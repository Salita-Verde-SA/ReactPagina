import { AsistenciaService } from '../services/asistenciaService'
import { usePaginada } from '../hooks/usePaginada'
import { TEXTOS, textoDeError } from '../utils/textos'
import EventoCard from '../components/EventoCard'
import Alerta from '../components/ui/Alerta'
import Boton from '../components/ui/Boton'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Esqueleto from '../components/ui/Esqueleto'
import EstadoVacio from '../components/ui/EstadoVacio'
import '../css/ui/pagina.css'

const TAMANIO = 12

/** Eventos a los que le di "me gusta" (próximos primero). Solo se ve lo propio: nunca los likes de otras personas. */
function Favoritos() {
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(
    (pagina) => AsistenciaService.favoritos({ page: pagina, size: TAMANIO }),
    'favoritos'
  )

  const cuerpo = () => {
    if (error) {
      return (
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
          {textoDeError(error, 'No pudimos cargar tus favoritos.')}
        </Alerta>
      )
    }
    if (cargando) return <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando favoritos…" />
    if (items.length === 0) {
      return (
        <EstadoVacio
          icono="corazon"
          texto={TEXTOS.favoritosVacio.texto}
          accion={{ texto: TEXTOS.favoritosVacio.accion, to: '/buscar' }}
        />
      )
    }
    return (
      <>
        <div className="ui-grilla-eventos">
          {items.map((evento) => (
            <EventoCard key={evento.id} evento={evento} />
          ))}
        </div>
        {hayMas && (
          <Boton onClick={verMas} disabled={cargandoMas}>
            Ver más
          </Boton>
        )}
      </>
    )
  }

  return (
    <div className="ui-pagina">
      <CabeceraPagina titulo="Favoritos" subtitulo="Los eventos que te gustaron" volverA="/" volverTexto="Volver al inicio" />
      {cuerpo()}
    </div>
  )
}

export default Favoritos
