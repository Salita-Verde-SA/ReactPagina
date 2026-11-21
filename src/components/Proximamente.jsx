import { Link } from 'react-router-dom'
import '../css/ProfileUser/settingsUser.css'
import '../css/components/Proximamente.css'

/**
 * Estado "Próximamente" para páginas cuya funcionalidad aún no existe.
 * @param {string} titulo Título de la página.
 * @param {string} [texto] Descripción de lo que va a ofrecer.
 * @param {string} [fase] Fase prevista del roadmap (ej. "Fase 4").
 * @param {string} [volverA] Ruta del enlace de vuelta.
 * @param {string} [volverTexto] Texto del enlace de vuelta.
 */
function Proximamente({
  titulo,
  texto = 'Estamos trabajando en esta sección. Pronto vas a poder usarla.',
  fase,
  volverA = '/',
  volverTexto = 'Volver',
}) {
  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container proximamente">
        <Link to={volverA} className="back-link">
          <i className="bi bi-arrow-left"></i> {volverTexto}
        </Link>

        <h2>{titulo}</h2>

        <span className="proximamente__etiqueta">Próximamente</span>
        <p className="proximamente__texto">{texto}</p>
        {fase && <p className="proximamente__fase">Fase prevista: {fase}</p>}
      </div>
    </div>
  )
}

export default Proximamente
