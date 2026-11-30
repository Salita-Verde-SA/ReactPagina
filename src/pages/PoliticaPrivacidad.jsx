import CabeceraPagina from '../components/ui/CabeceraPagina';
import Boton from '../components/ui/Boton';
import Icono from '../components/ui/Icono';
import { useVolverConfiguracion } from '../hooks/useVolverConfiguracion';
import '../css/paginas/politicas.css';

function PoliticaPrivacidad() {
  const { volverA, volverTexto } = useVolverConfiguracion();
  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina
        titulo="Política de privacidad"
        subtitulo="Consultá cómo manejamos tus datos."
        volverA={volverA}
        volverTexto={volverTexto}
      />
      <div>
        <Boton variante="secundario" to="/politica-privacidad-contenido">
          <Icono nombre="documento" /> Leer la política de privacidad
        </Boton>
      </div>
    </div>
  );
}

export default PoliticaPrivacidad;
