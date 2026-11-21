import { useCallback, useEffect, useRef, useState } from 'react';
import { UserService } from '../services/UserService';
import { textoDeError } from '../utils/textos';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import Switch from '../components/ui/Switch';
import FilaAccion from '../components/ui/FilaAccion';
import Alerta from '../components/ui/Alerta';
import Esqueleto from '../components/ui/Esqueleto';
import { useConfirmar } from '../components/feedback/Confirmar';
import { useToast } from '../components/feedback/Toast';
import CuentasBloqueadas from '../components/social/CuentasBloqueadas';
import '../css/paginas/configuracion.css';
import '../css/ui/social.css';

const AUDIENCIAS = [
  { valor: 'TODOS', titulo: 'Todos' },
  { valor: 'AMIGOS', titulo: 'Mis amigos', texto: 'Personas que seguís y te siguen.' },
  { valor: 'SELECCION', titulo: 'Personas que elijo', texto: 'Solo las personas de tu lista.' },
  { valor: 'NADIE', titulo: 'Nadie', texto: 'Solo vos.' },
];

const textoTodos = (privada) => (privada ? 'Todos tus seguidores aprobados.' : 'Cualquier persona con cuenta en Rumble.');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** Privacidad de la cuenta y de la actividad. Cada cambio se guarda al instante (optimista, con reversión). */
function Privacidad() {
  const confirmar = useConfirmar();
  const { avisar } = useToast();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [intento, setIntento] = useState(0);
  const guardando = useRef(false);

  useEffect(() => {
    let vigente = true;
    setError(null);
    UserService.privacidad()
      .then((d) => vigente && setDatos(d))
      .catch((e) => vigente && setError(e));
    return () => {
      vigente = false;
    };
  }, [intento]);

  const guardar = useCallback(
    async (cambios, esperado, aviso = 'Guardado') => {
      if (guardando.current) return;
      guardando.current = true;
      const anterior = datos;
      setDatos({ ...datos, ...esperado });
      setMensaje('');
      try {
        const respuesta = await UserService.cambiarPrivacidad(cambios);
        setDatos((actual) => ({ ...actual, ...respuesta }));
        const aceptadas = respuesta?.solicitudesAceptadas ?? 0;
        setMensaje(cambios.privada === false && aceptadas > 0 ? `${aviso}. Se aceptaron ${plural(aceptadas, 'solicitud', 'solicitudes')}.` : aviso);
      } catch (e) {
        setDatos(anterior);
        avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos guardar el cambio.') });
      } finally {
        guardando.current = false;
      }
    },
    [datos, avisar]
  );

  const cambiarPrivada = async (nueva) => {
    if (nueva) {
      guardar({ privada: true }, { privada: true });
      return;
    }
    let pendientes = 0;
    try {
      pendientes = (await UserService.solicitudesRecibidas(0))?.totalElementos ?? 0;
    } catch (e) {
      avisar({ tipo: 'error', texto: textoDeError(e, 'No pudimos revisar tus solicitudes pendientes.') });
      return;
    }
    if (pendientes > 0) {
      const acepto = await confirmar({
        titulo: '¿Hacer pública tu cuenta?',
        mensaje: `${pendientes === 1 ? 'Se aceptará' : 'Se aceptarán'} ${plural(pendientes, 'solicitud pendiente', 'solicitudes pendientes')}. Quienes te lo pidieron van a poder ver tu actividad según la audiencia que elijas.`,
        textoConfirmar: 'Hacer pública',
      });
      if (!acepto) return;
    }
    guardar({ privada: false }, { privada: false });
  };

  if (error) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: () => setIntento((n) => n + 1) }}>
          {textoDeError(error, 'No pudimos cargar tu privacidad.')}
        </Alerta>
      </div>
    );
  }
  if (!datos) {
    return (
      <div className="ui-pagina ui-pagina--estrecha">
        <Esqueleto variante="fila" lineas={3} etiqueta="Cargando privacidad…" />
      </div>
    );
  }

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina titulo="Privacidad" subtitulo="Decidí quién te ve y quién ve a dónde vas." volverA="/configuracion" volverTexto="Volver a configuración" />

      <section className="ajustes-grupo" aria-labelledby="priv-cuenta">
        <SeccionCabecera id="priv-cuenta" titulo="Tu cuenta" />
        <div className="privacidad-fila">
          <div className="privacidad-fila__texto">
            <strong>Cuenta privada</strong>
            <span>
              Solo los seguidores que apruebes ven tus seguidores y a quién seguís. Tu foto, nombre y usuario siempre son
              visibles.
            </span>
          </div>
          <Switch marcado={datos.privada} etiqueta="Cuenta privada" onCambio={cambiarPrivada} />
        </div>
      </section>

      <section className="ajustes-grupo" aria-labelledby="priv-estado">
        <SeccionCabecera id="priv-estado" titulo="Estado de actividad" />
        <div className="privacidad-fila">
          <div className="privacidad-fila__texto">
            <strong>Mostrar mi estado de actividad</strong>
            <span>
              Solo lo ven tus amigos (personas que seguís y te siguen). Si lo desactivás, tampoco ves el de los demás.
            </span>
          </div>
          <Switch
            marcado={datos.mostrarEstadoActividad !== false}
            etiqueta="Mostrar mi estado de actividad"
            onCambio={(valor) => guardar({ mostrarEstadoActividad: valor }, { mostrarEstadoActividad: valor })}
          />
        </div>
      </section>

      <section className="ajustes-grupo" aria-labelledby="priv-actividad">
        <SeccionCabecera id="priv-actividad" titulo="Tu actividad" subtitulo="Los lugares y eventos a los que vas a ir." />
        <div role="radiogroup" aria-label="¿Quién puede ver a dónde voy?" className="privacidad-opciones">
          {AUDIENCIAS.map((op) => (
            <div key={op.valor} className="privacidad-opcion">
              <label>
                <input
                  type="radio"
                  name="audiencia"
                  value={op.valor}
                  checked={datos.audienciaActividad === op.valor}
                  onChange={() => guardar({ audienciaActividad: op.valor }, { audienciaActividad: op.valor })}
                />
                <span className="privacidad-opcion__texto">
                  <strong>{op.titulo}</strong>
                  <span>{op.valor === 'TODOS' ? textoTodos(datos.privada) : op.texto}</span>
                </span>
              </label>
              {op.valor === 'SELECCION' && datos.audienciaActividad === 'SELECCION' && (
                <div className="privacidad-opcion__extra">
                  <FilaAccion
                    titulo={`Elegir personas (${datos.cantidadSeleccion ?? 0})`}
                    to="/configuracion/privacidad/personas"
                  />
                  {!datos.cantidadSeleccion && <p>Nadie va a ver tu actividad hasta que elijas a alguien</p>}
                </div>
              )}
            </div>
          ))}
        </div>
        <p role="status" aria-live="polite" className="privacidad-guardado">
          {mensaje}
        </p>
      </section>

      <CuentasBloqueadas />
    </div>
  );
}

export default Privacidad;
