import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { UserService } from '../services/UserService';
import { construirUrl } from '../services/api';
import { textoDeError } from '../utils/textos';
import { esGerente } from '../utils/roles';
import { comentarioDeEnlace } from '../utils/enlacesFoto';

import HojaCompartir from '../components/evento/HojaCompartir';
import CabeceraPerfil from '../components/perfil/CabeceraPerfil';
import SeguirUsuario from '../components/social/SeguirUsuario';
import BotonCircular from '../components/ui/BotonCircular';
import { useConfirmar } from '../components/feedback/Confirmar';
import { useToast } from '../components/feedback/Toast';
import Alerta from '../components/ui/Alerta';
import Esqueleto from '../components/ui/Esqueleto';
import PerfilBloqueado from '../components/ui/PerfilBloqueado';
import SeguidoPor from '../components/social/SeguidoPor';
import SeccionesPerfil from '../components/perfil/SeccionesPerfil';
import { useSeccionesPerfil } from '../hooks/useSeccionesPerfil';
import '../css/paginas/perfil.css';

/** Secciones de otra persona: una sola petición; el servidor ya filtró por privacidad. */
function SeccionesDePersona({ usuarioId, nombre, duenio }) {
  const s = useSeccionesPerfil(usuarioId);
  const [parametros, setParametros] = useSearchParams();
  return (
    <SeccionesPerfil
      usuarioId={usuarioId}
      nombre={nombre}
      secciones={s.secciones}
      cargando={s.cargando}
      error={s.error}
      prohibido={s.prohibido}
      onReintentar={s.reintentar}
      duenio={duenio}
      fotoInicial={parametros.get('foto')}
      albumInicial={parametros.get('album')}
      comentarioInicial={comentarioDeEnlace(parametros)}
      onFotoInicialAbierta={() =>
        setParametros((p) => {
          const n = new URLSearchParams(p);
          n.delete('foto');
          n.delete('album');
          n.delete('comentario');
          return n;
        }, { replace: true })
      }
    />
  );
}

/** Perfil de otro usuario. El servidor decide el nivel (COMPLETO | RESTRINGIDO); aquí solo se muestra. */
function UserProfile() {
  const { usuario: currentUser } = useAuth();
  const { username } = useParams();
  const navigate = useNavigate();
  const confirmar = useConfirmar();
  const { avisar } = useToast();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  const menuRef = useRef(null);
  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState(null);
  const [delta, setDelta] = useState(0);
  const [intento, setIntento] = useState(0);
  const [enComun, setEnComun] = useState(null);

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

  // "Seguido por": solo con sesión y en perfiles ajenos; si falla simplemente no se muestra
  const perfilId = perfil?.id;
  const miId = currentUser?.id;
  useEffect(() => {
    setEnComun(null);
    if (!perfilId || !miId || perfilId === miId) return undefined;
    let vigente = true;
    Promise.resolve(UserService.seguidoresEnComun(perfilId))
      .then((datos) => vigente && setEnComun(datos))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [perfilId, miId]);

  const alCambiarSeguidores = useCallback((d) => setDelta(d), []);

  const bloquear = async (nombre) => {
    setMenuAbierto(false);
    const acepto = await confirmar({
      titulo: `¿Bloquear a ${nombre}?`,
      mensaje: `${nombre} y vos dejan de seguirse y no van a poder verse ni buscarse. Si cambiás de idea, podés desbloquearla en Configuración, pero los seguimientos no se restauran.`,
      textoConfirmar: 'Bloquear',
      destructivo: true,
    });
    if (!acepto) return;
    try {
      await UserService.bloquear(perfil.id);
      navigate('/conexiones', { replace: true });
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos bloquear la cuenta.') });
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
        bio={perfil.bio}
        verificado={perfil.verificado === true}
        foto={foto}
        esGerente={esGerente(perfil)}
        estado={perfil.estadoActividad}
        seguidoPor={
          <SeguidoPor
            total={enComun?.total}
            muestra={enComun?.muestra}
            to={restringido ? undefined : `/perfil/${username}/seguidores`}
          />
        }
        estadisticas={{
          seguidores: (perfil.cantidadSeguidores + delta).toLocaleString(),
          seguidos: perfil.cantidadSeguidos,
          checkIns: perfil.cantidadEventosAsistidos,
        }}
        hrefSeguidores={restringido ? undefined : `/perfil/${username}/seguidores`}
        hrefSeguidos={restringido ? undefined : `/perfil/${username}/seguidos`}
        accion={
          <>
            <SeguirUsuario
              usuarioId={perfil.id}
              nombre={nombre}
              relacionInicial={perfil.relacion}
              conMensaje
              onDeltaSeguidores={alCambiarSeguidores}
            />
            <div className="perfil-menu" ref={menuRef}>
              <BotonCircular
                etiqueta="Más opciones"
                icono="mas-opciones"
                tamanio="sm"
                aria-haspopup="menu"
                aria-expanded={menuAbierto}
                onClick={() => setMenuAbierto((v) => !v)}
              />
              {menuAbierto && (
                <div role="menu" className="perfil-menu__lista ui-vidrio">
                  {/* "Compartir" vive en el menú (celular y escritorio) para no ocupar lugar en la fila de acciones */}
                  <button type="button" role="menuitem" className="perfil-menu__item perfil-menu__item--neutro" onClick={() => { setMenuAbierto(false); setCompartiendo(true); }}>
                    Compartir perfil
                  </button>
                  <button type="button" role="menuitem" className="perfil-menu__item" onClick={() => bloquear(nombre)}>
                    Bloquear a {nombre}
                  </button>
                </div>
              )}
            </div>
          </>
        }
      />

      {restringido ? (
        <PerfilBloqueado />
      ) : (
        <>
          {perfil.actividadVisible ? (
            <SeccionesDePersona usuarioId={perfil.id} nombre={nombre} duenio={{ nombre, username: perfil.username, foto, verificado: perfil.verificado === true }} />
          ) : (
            <p className="perfil-vacio">{nombre.split(' ')[0]} no comparte su actividad.</p>
          )}
        </>
      )}

      {compartiendo && (
        <HojaCompartir
          contenido={{ tipo: 'perfil', perfil }}
          onCerrar={() => {
            setCompartiendo(false);
            // el ítem del menú ya no existe: el foco vuelve al botón "Más opciones"
            setTimeout(() => menuRef.current?.querySelector('button')?.focus(), 0);
          }}
        />
      )}
    </div>
  );
}

export default UserProfile;
