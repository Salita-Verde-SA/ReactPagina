import { useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService';
import { construirUrl } from '../services/api';
import { textoDeError } from '../utils/textos';
import { esGerente } from '../utils/roles';

import CabeceraPerfil from '../components/perfil/CabeceraPerfil';
import SeguirUsuario from '../components/social/SeguirUsuario';
import Alerta from '../components/ui/Alerta';
import Esqueleto from '../components/ui/Esqueleto';
import PerfilBloqueado from '../components/ui/PerfilBloqueado';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import '../css/paginas/perfil.css';

/** Perfil de otro usuario. El servidor decide el nivel (COMPLETO | RESTRINGIDO); aquí solo se muestra. */
function UserProfile() {
  const { showModal } = useContext(ModalContext);
  const { usuario: currentUser } = useAuth();
  const { username } = useParams();
  const navigate = useNavigate();

  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState(null);
  const [delta, setDelta] = useState(0);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    setPerfil(null);
    setError(null);
    setDelta(0);
    UserService.perfilPorUsername(username)
      .then((datos) => vigente && setPerfil(datos))
      .catch((e) => {
        if (!vigente) return;
        if (e?.status === 404) navigate('/404', { replace: true });
        else setError(e);
      });
    return () => {
      vigente = false;
    };
  }, [username, navigate, intento]);

  const alCambiarSeguidores = useCallback((d) => setDelta(d), []);

  const compartir = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: `Perfil de ${perfil?.nombre ?? username}`, url }).catch(() => {});
    } else {
      navigator.clipboard
        .writeText(url)
        .then(() => showModal('Enlace copiado', 'Copiamos el enlace del perfil.', 'info'))
        .catch(() => showModal('No se pudo copiar', 'No pudimos copiar el enlace al portapapeles.', 'error'));
    }
  };

  if (error) {
    return (
      <div className="ui-pagina perfil">
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: () => setIntento((n) => n + 1) }}>
          {textoDeError(error, 'No pudimos cargar el perfil.')}
        </Alerta>
      </div>
    );
  }
  if (!perfil) {
    return (
      <div className="ui-pagina perfil">
        <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando perfil…" />
      </div>
    );
  }
  if (currentUser && currentUser.id === perfil.id) {
    return <Navigate to="/perfil" replace />;
  }

  const nombre = [perfil.nombre, perfil.apellido].filter(Boolean).join(' ') || perfil.username;
  const restringido = perfil.nivel === 'RESTRINGIDO';
  const foto =
    perfil.fotoPerfil && perfil.fotoPerfil.trim() !== '' && perfil.fotoPerfil !== 'null'
      ? construirUrl(`/usuarios/${perfil.id}/foto-perfil`)
      : undefined;

  return (
    <div className="ui-pagina perfil">
      <CabeceraPerfil
        nombre={nombre}
        username={perfil.username}
        foto={foto}
        esGerente={esGerente(perfil)}
        estadisticas={{
          seguidores: (perfil.cantidadSeguidores + delta).toLocaleString(),
          seguidos: perfil.cantidadSeguidos,
          checkIns: perfil.cantidadEventosAsistidos || 0,
        }}
        hrefSeguidores={restringido ? undefined : `/perfil/${username}/seguidores`}
        hrefSeguidos={restringido ? undefined : `/perfil/${username}/seguidos`}
        onCompartir={compartir}
        accion={
          <SeguirUsuario
            usuarioId={perfil.id}
            nombre={nombre}
            relacionInicial={perfil.relacion}
            onDeltaSeguidores={alCambiarSeguidores}
          />
        }
      />

      {restringido ? (
        <PerfilBloqueado />
      ) : (
        <>
          <section className="perfil-seccion" aria-labelledby="perfil-lugares">
            <SeccionCabecera id="perfil-lugares" titulo={`Lugares favoritos de ${nombre.split(' ')[0]}`} />
            <p className="perfil-vacio">Aún no tiene lugares favoritos.</p>
          </section>

          <section className="perfil-seccion" aria-labelledby="perfil-actividad">
            <SeccionCabecera id="perfil-actividad" titulo="Actividad" />
            <p className="perfil-vacio">
              {perfil.actividadVisible
                ? 'Todavía no hay actividad para mostrar.'
                : `${nombre.split(' ')[0]} no comparte su actividad.`}
            </p>
          </section>
        </>
      )}
    </div>
  );
}

export default UserProfile;
