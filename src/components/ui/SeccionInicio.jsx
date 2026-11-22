import EventoCard from '../EventoCard'
import { lugaresData } from '../../utils/catalogos'
import AgendaEventos from './AgendaEventos'
import Carrusel from './Carrusel'
import CirculoLugar from './CirculoLugar'
import SeccionCabecera from './SeccionCabecera'

/** Parámetros de `/buscar` de "Mostrar todo": solo si el servidor dijo que la sección se puede expresar allí. */
function enlaceVerTodo(verTodo) {
  if (!verTodo || Object.keys(verTodo).length === 0) return undefined
  return `/buscar?${new URLSearchParams(verTodo).toString()}`
}

/**
 * Sección de categoría del inicio (`GET /inicio/secciones`) con la presentación que indica el servidor
 * (o la alternativa que resolvió `resolverPresentaciones`). Sin ítems no renderiza nada: nunca un encabezado vacío.
 */
function SeccionInicio({ seccion, presentacion = seccion.presentacion }) {
  const { titulo, subtitulo, verTodo, eventos, lugares } = seccion
  const to = enlaceVerTodo(verTodo)

  if (presentacion === 'LUGARES') {
    if (!lugares?.length) return null
    return (
      <Carrusel titulo={titulo} subtitulo={subtitulo} className="ui-lugares">
        {lugares.map((lugar) => (
          <CirculoLugar key={lugar.id} lugar={lugar} etiquetaTipo={lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label} />
        ))}
      </Carrusel>
    )
  }

  if (!eventos?.length) return null

  if (presentacion === 'CARRUSEL') {
    return (
      <Carrusel titulo={titulo} subtitulo={subtitulo} to={to}>
        {eventos.map((evento) => (
          <EventoCard key={evento.id} evento={evento} variante="horizontal" />
        ))}
      </Carrusel>
    )
  }

  return (
    <section className="ui-seccion">
      <SeccionCabecera titulo={titulo} subtitulo={subtitulo} to={to} />
      {presentacion === 'AGENDA' ? (
        <AgendaEventos eventos={eventos} maximo={6} />
      ) : (
        <div className="ui-bloques">
          {eventos.map((evento) => (
            <EventoCard key={evento.id} evento={evento} />
          ))}
        </div>
      )}
    </section>
  )
}

export default SeccionInicio
