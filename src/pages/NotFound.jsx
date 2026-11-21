import PaginaError from '../components/ui/PaginaError';
import { TEXTOS } from '../utils/textos';

function NotFound() {
  const { titulo, texto, accion, accionSecundaria } = TEXTOS.error404;
  return (
    <PaginaError
      titulo={titulo}
      texto={texto}
      acciones={[
        { texto: accion, to: '/' },
        { texto: accionSecundaria, to: '/buscar' },
      ]}
    />
  );
}

export default NotFound;
