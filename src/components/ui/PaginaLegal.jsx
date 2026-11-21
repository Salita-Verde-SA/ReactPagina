import CabeceraPagina from './CabeceraPagina'
import Boton from './Boton'
import Icono from './Icono'

/**
 * Página de texto largo (quiénes somos, políticas): cabecera de página y una columna de lectura
 * (máx. 72 caracteres). Repite el enlace de vuelta al final.
 */
function PaginaLegal({ titulo, subtitulo, volverA, volverTexto, children }) {
  return (
    <div className="ui-pagina legal">
      <CabeceraPagina titulo={titulo} subtitulo={subtitulo} volverA={volverA} volverTexto={volverTexto} />
      <div className="legal-texto">{children}</div>
      <div className="legal-pie">
        <Boton variante="secundario" to={volverA}>
          <Icono nombre="volver" /> {volverTexto}
        </Boton>
      </div>
    </div>
  )
}

export default PaginaLegal
