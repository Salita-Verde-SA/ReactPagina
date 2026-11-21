import Boton from './Boton'
import Icono from './Icono'
import '../../css/paginas/notFound.css'

/**
 * Página de error (404, 403): un único elemento firma, el título grande con el resplandor verde de la marca
 * y el caminante de la home; una línea de texto y las acciones. El destello respeta `prefers-reduced-motion`.
 */
function PaginaError({ titulo, texto, acciones }) {
  return (
    <div className="ui-pagina pagina-error">
      <span className="pagina-error__marca" aria-hidden="true">
        <Icono nombre="salir" />
      </span>
      <h1 className="pagina-error__titulo">{titulo}</h1>
      <p className="pagina-error__texto">{texto}</p>
      <div className="pagina-error__acciones">
        {acciones.map((accion, i) => (
          <Boton key={accion.to} variante={i === 0 ? 'primario' : 'secundario'} to={accion.to}>
            {accion.texto}
          </Boton>
        ))}
      </div>
    </div>
  )
}

export default PaginaError
