import CabeceraPagina from './ui/CabeceraPagina'
import EstadoVacio from './ui/EstadoVacio'
import Insignia from './ui/Insignia'
import '../css/paginas/proximamente.css'

/**
 * Estado "Próximamente" para páginas cuya funcionalidad aún no existe.
 * @param {string} titulo Título de la página.
 * @param {string} [texto] Descripción de lo que va a ofrecer.
 * @param {string} [icono] Ícono local de la sección (por defecto "reloj").
 * @param {string} [volverA] Ruta del enlace de vuelta.
 * @param {string} [volverTexto] Texto del enlace de vuelta.
 */
function Proximamente({
  titulo,
  texto = 'Estamos trabajando en esta sección. Pronto vas a poder usarla.',
  icono = 'reloj',
  volverA = '/',
  volverTexto = 'Volver',
}) {
  return (
    <div className="ui-pagina proximamente">
      <CabeceraPagina titulo={titulo} volverA={volverA} volverTexto={volverTexto} />
      <EstadoVacio
        icono={icono}
        insignia={<Insignia>Próximamente</Insignia>}
        texto={texto}
      />
    </div>
  )
}

export default Proximamente
