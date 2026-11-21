import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService';
import { TEXTOS, textoDeError } from '../utils/textos';
import { nombreVisible } from '../utils/usuarios';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import Buscador from '../components/ui/Buscador';
import Alerta from '../components/ui/Alerta';
import Esqueleto from '../components/ui/Esqueleto';
import EstadoVacio from '../components/ui/EstadoVacio';
import ListaConexiones from '../components/social/ListaConexiones';
import SeguirUsuario from '../components/social/SeguirUsuario';
import TarjetaUsuario from '../components/social/TarjetaUsuario';
import { PESTANAS_CONEXIONES } from '../components/social/pestanasConexiones';
import '../css/paginas/amigos.css';

const MIN_CARACTERES_BUSQUEDA = 2;
const ESPERA_BUSQUEDA_MS = 500;

function pestanaDe(ruta) {
  if (ruta.includes('/seguidores')) return 'seguidores';
  if (ruta.includes('/seguidos')) return 'seguidos';
  return 'buscar';
}

/** Conexiones propias: buscar gente, mis seguidores y a quién sigo. Las solicitudes viven en /solicitudes. */
function AmigosBusquedaySolicitudes() {
  const { usuario: currentUser } = useAuth();
  const { pathname } = useLocation();
  const activeTab = pestanaDe(pathname);

  const [termino, setTermino] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (activeTab !== 'buscar') return undefined;
    const texto = termino.trim();
    if (texto.length < MIN_CARACTERES_BUSQUEDA) {
      setResultados([]);
      setError(null);
      setBuscando(false);
      return undefined;
    }
    let vigente = true;
    const timer = setTimeout(async () => {
      setBuscando(true);
      setError(null);
      try {
        const pagina = await UserService.buscar(texto);
        if (vigente) setResultados((pagina?.contenido ?? []).filter((u) => u.id !== currentUser?.id));
      } catch (e) {
        if (vigente) {
          setResultados([]);
          setError(e);
        }
      } finally {
        if (vigente) setBuscando(false);
      }
    }, ESPERA_BUSQUEDA_MS);
    return () => {
      vigente = false;
      clearTimeout(timer);
    };
  }, [termino, activeTab, currentUser?.id]);

  const cuerpoBusqueda = () => {
    if (error) return <Alerta variante="error">{textoDeError(error, 'No pudimos buscar. Probá de nuevo.')}</Alerta>;
    if (buscando) return <Esqueleto variante="fila" lineas={3} etiqueta="Buscando…" />;
    if (resultados.length > 0) {
      return (
        <ul className="amigos-lista">
          {resultados.map((u) => (
            <li key={u.id}>
              <TarjetaUsuario usuario={u} accion={<SeguirUsuario usuarioId={u.id} nombre={nombreVisible(u)} />} />
            </li>
          ))}
        </ul>
      );
    }
    return termino.trim().length >= MIN_CARACTERES_BUSQUEDA ? (
      <EstadoVacio icono="buscar" texto={TEXTOS.busquedaVacia.texto} />
    ) : (
      <EstadoVacio icono="buscar" texto="Escribí al menos 2 caracteres para buscar." />
    );
  };

  return (
    <div className="ui-pagina amigos">
      <CabeceraPagina titulo="Conexiones" subtitulo="Encontrá gente y mirá a quién seguís." />
      <Segmentado etiqueta="Conexiones" opciones={PESTANAS_CONEXIONES} valor={activeTab} />
      {activeTab === 'buscar' ? (
        <>
          <Buscador
            valor={termino}
            onCambio={setTermino}
            onEnviar={() => {}}
            etiqueta="Buscar usuarios"
            placeholder="Buscar por nombre de usuario..."
          />
          {cuerpoBusqueda()}
        </>
      ) : (
        currentUser?.id && (
          <ListaConexiones usuarioId={currentUser.id} tipo={activeTab} usuarioActualId={currentUser.id} propia />
        )
      )}
    </div>
  );
}

export default AmigosBusquedaySolicitudes;
