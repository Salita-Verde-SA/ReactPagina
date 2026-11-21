import { useState } from 'react';
import { UserService } from '../services/UserService';
import { usePaginada } from '../hooks/usePaginada';
import { textoDeError } from '../utils/textos';
import { nombreVisible } from '../utils/usuarios';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import Alerta from '../components/ui/Alerta';
import Boton from '../components/ui/Boton';
import Esqueleto from '../components/ui/Esqueleto';
import EstadoVacio from '../components/ui/EstadoVacio';
import { useToast } from '../components/feedback/Toast';
import SeguirUsuario from '../components/social/SeguirUsuario';
import TarjetaUsuario from '../components/social/TarjetaUsuario';
import { PESTANAS_CONEXIONES } from '../components/social/pestanasConexiones';
import '../css/paginas/amigos.css';

const SUBPESTANAS = [
  { valor: 'recibidas', etiqueta: 'Recibidas' },
  { valor: 'enviadas', etiqueta: 'Enviadas' },
];

const VACIOS = {
  recibidas: 'No tenés solicitudes pendientes.',
  enviadas: 'No enviaste solicitudes pendientes.',
};

function ListaSolicitudes({ tipo }) {
  const { avisar } = useToast();
  const [aceptadas, setAceptadas] = useState({});
  const [ocupadas, setOcupadas] = useState({});
  const { items, cargando, cargandoMas, error, hayMas, verMas, quitar, reintentar } = usePaginada(
    (pagina) => (tipo === 'recibidas' ? UserService.solicitudesRecibidas(pagina) : UserService.solicitudesEnviadas(pagina)),
    tipo
  );

  const ocupar = (id, valor) => setOcupadas((previas) => ({ ...previas, [id]: valor }));

  const responder = async (solicitud, accion) => {
    ocupar(solicitud.id, true);
    try {
      if (accion === 'aceptar') {
        await UserService.aceptar(solicitud.id);
        setAceptadas((previas) => ({ ...previas, [solicitud.id]: true }));
      } else if (accion === 'rechazar') {
        await UserService.rechazar(solicitud.id);
        quitar((s) => s.id === solicitud.id);
      } else {
        await UserService.dejarDeSeguir(solicitud.usuario.id);
        quitar((s) => s.id === solicitud.id);
      }
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos completar la acción.') });
      if (e?.status === 409) quitar((s) => s.id === solicitud.id);
    } finally {
      ocupar(solicitud.id, false);
    }
  };

  if (error) {
    return (
      <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
        {textoDeError(error, 'No pudimos cargar las solicitudes.')}
      </Alerta>
    );
  }
  if (cargando) return <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />;
  if (items.length === 0) return <EstadoVacio icono="usuario-mas" texto={VACIOS[tipo]} />;

  return (
    <>
      <ul className="amigos-lista">
        {items.map((solicitud) => {
          const nombre = nombreVisible(solicitud.usuario);
          const ocupada = Boolean(ocupadas[solicitud.id]);
          let accion;
          if (tipo === 'enviadas') {
            accion = (
              <Boton variante="secundario" disabled={ocupada} aria-label={`Cancelar solicitud a ${nombre}`} onClick={() => responder(solicitud, 'cancelar')}>
                Cancelar
              </Boton>
            );
          } else if (aceptadas[solicitud.id]) {
            accion = (
              <SeguirUsuario
                usuarioId={solicitud.usuario.id}
                nombre={nombre}
                relacionInicial={{
                  siguiendo: false, solicitado: false, teSigue: true, mutuo: false,
                  privada: Boolean(solicitud.usuario.privada), solicitudRecibidaId: null,
                }}
              />
            );
          } else {
            accion = (
              <div className="ui-seguir-grupo">
                <Boton variante="primario" disabled={ocupada} aria-label={`Aceptar solicitud de ${nombre}`} onClick={() => responder(solicitud, 'aceptar')}>
                  Aceptar
                </Boton>
                <Boton variante="secundario" disabled={ocupada} aria-label={`Eliminar solicitud de ${nombre}`} onClick={() => responder(solicitud, 'rechazar')}>
                  Eliminar
                </Boton>
              </div>
            );
          }
          return (
            <li key={solicitud.id}>
              <TarjetaUsuario usuario={solicitud.usuario} accion={accion} />
            </li>
          );
        })}
      </ul>
      {hayMas && (
        <Boton variante="secundario" onClick={verMas} disabled={cargandoMas} aria-busy={cargandoMas}>
          Ver más
        </Boton>
      )}
    </>
  );
}

/** Bandeja de solicitudes de seguimiento: recibidas (aceptar / eliminar) y enviadas (cancelar). */
function Solicitudes() {
  const [tipo, setTipo] = useState('recibidas');
  return (
    <div className="ui-pagina amigos">
      <CabeceraPagina titulo="Solicitudes" subtitulo="Quién quiere seguirte y a quién se lo pediste." />
      <Segmentado etiqueta="Conexiones" opciones={PESTANAS_CONEXIONES} valor="solicitudes" />
      <Segmentado etiqueta="Tipo de solicitudes" opciones={SUBPESTANAS} valor={tipo} onCambio={setTipo} />
      <ListaSolicitudes key={tipo} tipo={tipo} />
    </div>
  );
}

export default Solicitudes;
