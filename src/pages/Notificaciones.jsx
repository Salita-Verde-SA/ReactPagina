import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { notificacionesService } from '../services/notificacionesService';
import { UserService } from '../services/UserService';
import { usePaginada } from '../hooks/usePaginada';
import { avisarNoLeidas } from '../hooks/useNoLeidas';
import { TEXTOS, textoDeError } from '../utils/textos';
import { nombreVisible, urlFotoUsuario } from '../utils/usuarios';
import { FototecaService } from '../services/fototecaService';
import { enlaceNotificacionFoto } from '../utils/enlacesFoto';
import { textoNotificacionFoto } from '../utils/interaccionesFoto';
import NombreUsuario from '../components/ui/NombreUsuario';
import { tiempoRelativo } from '../utils/tiempoRelativo';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import FilaAccion from '../components/ui/FilaAccion';
import Avatar from '../components/ui/Avatar';
import Alerta from '../components/ui/Alerta';
import Boton from '../components/ui/Boton';
import Esqueleto from '../components/ui/Esqueleto';
import EstadoVacio from '../components/ui/EstadoVacio';
import SeguirUsuario from '../components/social/SeguirUsuario';
import '../css/paginas/amigos.css';
import '../css/ui/social.css';

const TIPOS_DE_FOTO = ['ME_GUSTA_FOTO', 'COMENTARIO_FOTO'];

const TEXTO_POR_TIPO = {
  NUEVO_SEGUIDOR: 'empezó a seguirte.',
  SOLICITUD_ACEPTADA: 'aceptó tu solicitud.',
  SOLICITUD_RECIBIDA: 'quiere seguirte.',
};


/** Avisos de la red social. Al mostrarse, las no leídas pasan a leídas y la campana se actualiza. */
function Notificaciones() {
  const [pendientes, setPendientes] = useState(0);
  const marcadas = useRef(new Set());
  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(
    (pagina) => notificacionesService.listar(pagina),
    'notificaciones'
  );

  useEffect(() => {
    UserService.solicitudesRecibidas(0)
      .then((p) => setPendientes(p?.totalElementos ?? 0))
      .catch(() => setPendientes(0));
  }, []);

  useEffect(() => {
    const ids = items.filter((n) => !n.leida && !marcadas.current.has(n.id)).map((n) => n.id);
    if (ids.length === 0) return;
    ids.forEach((id) => marcadas.current.add(id));
    notificacionesService
      .marcarLeidas(ids)
      .then((r) => avisarNoLeidas(r?.cantidad ?? 0))
      .catch(() => ids.forEach((id) => marcadas.current.delete(id)));
  }, [items]);

  const cuerpo = () => {
    if (error) {
      return (
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
          {textoDeError(error, 'No pudimos cargar tus notificaciones.')}
        </Alerta>
      );
    }
    if (cargando) return <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />;
    if (items.length === 0) return <EstadoVacio icono="campana" texto={TEXTOS.notificacionesVacio.texto} />;
    return (
      <>
        <ul className="notificaciones-lista">
          {items.map((n) => {
            const nombre = nombreVisible(n.actor);
            if (TIPOS_DE_FOTO.includes(n.tipo) && n.foto) {
              return (
                <li key={n.id} className="notificacion notificacion--foto">
                  {/* La foto de quien dio me gusta o comentó lleva a su perfil; el resto de la fila abre la foto */}
                  <Link to={`/perfil/${n.actor.username}`} className="notificacion__avatar" aria-label={`Ver el perfil de ${nombre}`}>
                    <Avatar src={urlFotoUsuario(n.actor)} nombre={nombre} tamanio="md" />
                  </Link>
                  <Link to={enlaceNotificacionFoto(n)} className="notificacion__id">
                    <span className="notificacion__texto">
                      <span>{textoNotificacionFoto(n)}</span>
                      <span className="notificacion__tiempo">
                        {tiempoRelativo(n.creada)}
                        {!n.leida && <span className="solo-lectores">Sin leer</span>}
                      </span>
                    </span>
                    {!n.leida && <span className="notificacion__punto" aria-hidden="true" />}
                    <img className="notificacion__miniatura" src={FototecaService.urlFoto(n.foto)} alt="" loading="lazy" />
                  </Link>
                </li>
              );
            }
            return (
              <li key={n.id} className={`notificacion notificacion--con-acciones`}>
                <Link to={`/perfil/${n.actor.username}`} className="notificacion__id">
                  <Avatar src={urlFotoUsuario(n.actor)} nombre={nombre} tamanio="md" />
                  <span className="notificacion__texto">
                    <span>
                      <strong>
                        <NombreUsuario verificado={n.actor.verificado === true}>{nombre}</NombreUsuario>
                      </strong>{' '}
                      {TEXTO_POR_TIPO[n.tipo] ?? ''}
                    </span>
                    <span className="notificacion__tiempo">
                      {tiempoRelativo(n.creada)}
                      {!n.leida && <span className="solo-lectores">Sin leer</span>}
                    </span>
                  </span>
                  {!n.leida && <span className="notificacion__punto" aria-hidden="true" />}
                </Link>
                <div className="notificacion__acciones">
                  {/* Aceptar/Eliminar solo en "quiere seguirte": en las demás, una solicitud pendiente de esa persona no cuenta */}
                  <SeguirUsuario usuarioId={n.actor.id} nombre={nombre} mostrarRespuesta={n.tipo === 'SOLICITUD_RECIBIDA'} />
                </div>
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
  };

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina titulo="Notificaciones" />
      {pendientes > 0 && (
        <FilaAccion titulo="Solicitudes de seguimiento" texto={`${pendientes} ${pendientes === 1 ? 'pendiente' : 'pendientes'}`} to="/solicitudes" />
      )}
      {cuerpo()}
    </div>
  );
}

export default Notificaciones;
