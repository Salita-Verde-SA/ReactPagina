import { useMemo } from 'react'
import { eventoParaVistaPrevia, faltantes } from '../../utils/asistenteEvento'
import { formatearPrecio } from '../../utils/entradas'
import { fechaDatoClave } from '../../utils/fechasUi'
import { asistenteEvento } from '../../utils/textos'
import EventoCard from '../EventoCard'
import DatosClave from '../evento/DatosClave'
import PilaFotos from '../evento/PilaFotos'
import Alerta from '../ui/Alerta'

const T = asistenteEvento.revision

/**
 * Paso 4: la vista previa real (la tarjeta de las búsquedas y el hero del detalle, con el estado local y sin pedir
 * datos a la API) y la lista de faltantes, cada uno con un enlace al paso que lo arregla.
 */
function PasoRevision({ estado, lugar, eventoId, ahora, alIrAPaso, edicion }) {
  const pendientes = useMemo(() => faltantes(estado, ahora), [estado, ahora])
  const evento = useMemo(() => eventoParaVistaPrevia(estado, { id: eventoId ?? 'vista-previa', lugar, ahora }), [estado, lugar, eventoId, ahora])
  const desde = evento.precioMinimo
  const celdas = [
    { etiqueta: 'Cuándo', valor: fechaDatoClave(evento.fechaEvento), detalle: evento.horaEvento ? `${evento.horaEvento} h` : null },
    { etiqueta: 'Entrada', valor: estado.cobraEntrada ? (desde > 0 ? `desde ${formatearPrecio(desde)}` : null) : 'Gratis' },
    { etiqueta: 'Edad', valor: evento.edadMinima ? `+${evento.edadMinima}` : 'Todo público' },
  ]
  return (
    <section className="ae-paso" aria-labelledby="ae-revision-titulo">
      <header className="ae-paso__cabecera">
        <h2 id="ae-revision-titulo">{T.titulo}</h2>
      </header>

      {pendientes.length > 0 ? (
        <Alerta variante="advertencia" titulo={T.faltanTitulo}>
          <span className="ae-faltantes">
            {pendientes.map((f) => (
              <button key={f.etiqueta} type="button" className="ae-enlace" onClick={() => alIrAPaso(f.paso)}>
                {T.irAlPaso(f.etiqueta, f.paso)}
              </button>
            ))}
          </span>
        </Alerta>
      ) : (
        <Alerta variante="exito">{edicion ? T.listoEdicion : T.listo}</Alerta>
      )}

      <div className="ae-vista">
        <div>
          <h3>{T.vistaTarjeta}</h3>
          <div className="ae-vista__tarjeta">
            <EventoCard evento={evento} />
          </div>
        </div>
        <div>
          <h3>{T.vistaDetalle}</h3>
          <div className="ae-vista__hero">
            <PilaFotos evento={evento} />
            <h4 className="ae-vista__titulo">{evento.titulo}</h4>
            <DatosClave celdas={celdas} />
          </div>
        </div>
      </div>
    </section>
  )
}

export default PasoRevision
