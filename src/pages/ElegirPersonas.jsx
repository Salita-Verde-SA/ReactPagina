import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserService } from '../services/UserService';
import { usePaginada } from '../hooks/usePaginada';
import { textoDeError } from '../utils/textos';
import { nombreVisible } from '../utils/usuarios';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Buscador from '../components/ui/Buscador';
import Boton from '../components/ui/Boton';
import Chip from '../components/ui/Chip';
import Insignia from '../components/ui/Insignia';
import Alerta from '../components/ui/Alerta';
import Esqueleto from '../components/ui/Esqueleto';
import EstadoVacio from '../components/ui/EstadoVacio';
import Icono from '../components/ui/Icono';
import { useConfirmar } from '../components/feedback/Confirmar';
import { useToast } from '../components/feedback/Toast';
import TarjetaUsuario from '../components/social/TarjetaUsuario';
import '../css/paginas/amigos.css';
import '../css/ui/social.css';

const ESPERA_MS = 300;

/** Selector de "Personas que elijo": mis seguidores con casillas; se guarda solo el diff (agregar / quitar). */
function ElegirPersonas() {
  const navigate = useNavigate();
  const confirmar = useConfirmar();
  const { avisar } = useToast();
  const [texto, setTexto] = useState('');
  const [q, setQ] = useState(undefined);
  const [soloAmigos, setSoloAmigos] = useState(false);
  const [base, setBase] = useState(null); // cantidad elegida guardada en el servidor
  const [cambios, setCambios] = useState({}); // id -> true (agregar) | false (quitar), sin guardar
  const [guardadas, setGuardadas] = useState({}); // id -> estado ya guardado en esta sesión
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState('');

  const { items, cargando, cargandoMas, error, hayMas, verMas, reintentar } = usePaginada(
    (pagina) => UserService.candidatos({ q, page: pagina }),
    q ?? ''
  );

  useEffect(() => {
    UserService.privacidad()
      .then((p) => setBase(p?.cantidadSeleccion ?? 0))
      .catch(() => setBase(0));
  }, []);

  useEffect(() => {
    const espera = setTimeout(() => {
      const limpio = texto.trim();
      setQ(limpio.length > 0 ? limpio : undefined);
    }, ESPERA_MS);
    return () => clearTimeout(espera);
  }, [texto]);

  // Estado guardado de una persona (lo último guardado aquí o lo que vino del servidor) y el vigente.
  const baseDe = useCallback((c) => (c.id in guardadas ? guardadas[c.id] : c.seleccionado), [guardadas]);
  const marcada = (c) => (c.id in cambios ? cambios[c.id] : baseDe(c));

  const diff = useMemo(() => {
    const agregar = [];
    const quitar = [];
    for (const [id, valor] of Object.entries(cambios)) (valor ? agregar : quitar).push(id);
    return { agregar, quitar };
  }, [cambios]);
  const sucio = diff.agregar.length + diff.quitar.length > 0;
  const elegidas = (base ?? 0) + diff.agregar.length - diff.quitar.length;

  useEffect(() => {
    if (!sucio) return undefined;
    const antesDeCerrar = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', antesDeCerrar);
    return () => window.removeEventListener('beforeunload', antesDeCerrar);
  }, [sucio]);

  const alternar = useCallback(
    (c) => {
      setAviso('');
      setCambios((previos) => {
        const siguiente = !(c.id in previos ? previos[c.id] : baseDe(c));
        const copia = { ...previos };
        if (siguiente === baseDe(c)) delete copia[c.id];
        else copia[c.id] = siguiente;
        return copia;
      });
    },
    [baseDe]
  );

  const guardar = async () => {
    setGuardando(true);
    try {
      const respuesta = await UserService.guardarSeleccion(diff);
      setBase(respuesta?.cantidadSeleccion ?? elegidas);
      setGuardadas((previas) => ({ ...previas, ...cambios }));
      setCambios({});
      setAviso('Guardado');
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos guardar tu selección.') });
    } finally {
      setGuardando(false);
    }
  };

  const volver = async () => {
    if (sucio) {
      const salir = await confirmar({
        titulo: '¿Salir sin guardar?',
        mensaje: 'Tenés cambios sin guardar. Si salís ahora, se pierden.',
        textoConfirmar: 'Salir sin guardar',
        textoCancelar: 'Seguir editando',
        destructivo: true,
      });
      if (!salir) return;
    }
    navigate('/configuracion/privacidad');
  };

  const visibles = soloAmigos ? items.filter((c) => c.amigo) : items;

  const cuerpo = () => {
    if (error) {
      return (
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: reintentar }}>
          {textoDeError(error, 'No pudimos cargar tus seguidores.')}
        </Alerta>
      );
    }
    if (cargando) return <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />;
    if (items.length === 0) {
      return (
        <EstadoVacio
          icono="amigos"
          texto={q ? 'No encontramos seguidores con ese nombre.' : 'Todavía no tenés seguidores.'}
        />
      );
    }
    return (
      <>
        <ul className="amigos-lista">
          {visibles.map((c) => {
            const activa = marcada(c);
            return (
              <li key={c.id}>
                <TarjetaUsuario
                  usuario={c}
                  accion={
                    <span className="ui-elegir">
                      {c.amigo && <Insignia>Amigo</Insignia>}
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={activa}
                        aria-label={`Elegir a ${nombreVisible(c)}`}
                        className="ui-casilla"
                        onClick={() => alternar(c)}
                      >
                        {activa && <Icono nombre="check" tamanio={16} />}
                      </button>
                    </span>
                  }
                />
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
    <div className="ui-pagina amigos">
      <CabeceraPagina
        titulo="Elegir personas"
        subtitulo="Solo ellas van a ver a dónde vas. Tienen que seguirte."
        acciones={
          <Boton variante="primario" onClick={guardar} disabled={!sucio || guardando} aria-busy={guardando}>
            Guardar
          </Boton>
        }
      />
      <div className="ui-elegir__barra">
        <Boton variante="fantasma" onClick={volver}>
          <Icono nombre="volver" /> Volver
        </Boton>
        <span className="ui-elegir__contador" aria-live="polite">
          {elegidas === 1 ? '1 elegida' : `${elegidas} elegidas`}
        </span>
      </div>
      <Buscador
        valor={texto}
        onCambio={setTexto}
        onEnviar={() => {}}
        etiqueta="Buscar entre tus seguidores"
        placeholder="Buscar por nombre o usuario"
      />
      <div>
        <Chip activo={soloAmigos} onClick={() => setSoloAmigos((v) => !v)}>
          Solo amigos
        </Chip>
      </div>
      <p role="status" aria-live="polite" className="privacidad-guardado">
        {aviso}
      </p>
      {cuerpo()}
    </div>
  );
}

export default ElegirPersonas;
