import CabeceraPagina from '../components/ui/CabeceraPagina';
import Boton from '../components/ui/Boton';
import Icono from '../components/ui/Icono';
import '../css/paginas/politicas.css';

function PoliticaPrivacidad() {
  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina
        titulo="Política de privacidad"
        subtitulo="Consultá cómo manejamos tus datos."
        volverA="/configuracion"
        volverTexto="Volver a Configuración"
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
