import { useState } from 'react'
import IconTile from '../components/ui/IconTile'
import Chip from '../components/ui/Chip'
import Boton from '../components/ui/Boton'
import BotonCircular from '../components/ui/BotonCircular'
import Buscador from '../components/ui/Buscador'
import Campo from '../components/ui/Campo'
import Switch from '../components/ui/Switch'
import Cantidad from '../components/ui/Cantidad'
import FilaAccion from '../components/ui/FilaAccion'
import SeccionCabecera from '../components/ui/SeccionCabecera'
import ChipFecha from '../components/ui/ChipFecha'
import Insignia from '../components/ui/Insignia'
import Icono from '../components/ui/Icono'
import { ICONOS } from '../components/ui/iconos'
import Avatar from '../components/ui/Avatar'
import Spinner from '../components/ui/Spinner'
import Esqueleto from '../components/ui/Esqueleto'
import Segmentado from '../components/ui/Segmentado'
import EstadoVacio from '../components/ui/EstadoVacio'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Pasos from '../components/ui/Pasos'
import FilaUsuario from '../components/ui/FilaUsuario'
import BotonSeguir from '../components/ui/BotonSeguir'
import PerfilBloqueado from '../components/ui/PerfilBloqueado'
import Alerta from '../components/ui/Alerta'
import { useToast } from '../components/feedback/Toast'
import { useConfirmar } from '../components/feedback/Confirmar'

/** Página de muestra de componentes `ui-`. Solo se registra en desarrollo (`/dev/ui`). */
function DevUi() {
  const [tipo, setTipo] = useState('todo')
  const [genero, setGenero] = useState('techno')
  const [tema, setTema] = useState(true)
  const [cant, setCant] = useState(2)
  const [vista, setVista] = useState('seguidores')
  const [paso, setPaso] = useState(1)
  const [seguir, setSeguir] = useState('seguir')
  const { avisar } = useToast()
  const confirmar = useConfirmar()

  const tipos = [
    ['todo', 'todo', 'Todo'],
    ['BOLICHE', 'BOLICHE', 'Boliches'],
    ['BAR', 'BAR', 'Bares'],
    ['FESTIVAL', 'FESTIVAL', 'Festivales'],
    ['STAND_UP', 'STAND_UP', 'Stand up'],
    ['TEATRO', 'TEATRO', 'Teatro'],
    ['PENA', 'PENA', 'Peñas'],
  ]

  return (
    <div className="ui-seccion" style={{ display: 'grid', gap: 28, paddingBottom: 40 }}>
      <SeccionCabecera titulo="Componentes" to="/" />

      <div className="ui-vidrio" role="group" aria-label="Filtrar por tipo de lugar" style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '14px 16px' }}>
        {tipos.map(([id, icono, etiqueta]) => (
          <IconTile key={id} icono={icono} etiqueta={etiqueta} activo={tipo === id} onClick={() => setTipo(id)} />
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', padding: '8px 4px' }}>
        {['techno', 'cachengue', 'trap'].map((g) => (
          <Chip key={g} etiqueta={g} activo={genero === g} onClick={() => setGenero(g)} />
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <Boton variante="primario">Primario</Boton>
        <Boton variante="primario" className="ui-boton--brillo">Con brillo</Boton>
        <Boton>Secundario</Boton>
        <Boton variante="peligro">Peligro</Boton>
        <Boton variante="fantasma">Fantasma</Boton>
        <Boton disabled>Deshabilitado</Boton>
        <BotonCircular etiqueta="Inicio" icono="inicio" />
        <BotonCircular etiqueta="Notificaciones" icono="campana" tamanio="sm" className="ui-circular--plano" />
        <BotonCircular etiqueta="Reproducir" icono="play" className="ui-circular--primario" />
      </div>

      <Buscador />
      <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
        <Campo etiqueta="Correo" type="email" placeholder="nombre@correo.com" />
        <Campo etiqueta="Contraseña" type="password" error="Mínimo 8 caracteres" />
        <Campo etiqueta="Descripción" as="textarea" />
      </div>

      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <Switch marcado={tema} onCambio={setTema} etiqueta="Tema oscuro" />
        <Switch marcado={!tema} onCambio={(v) => setTema(!v)} etiqueta="Otro interruptor" />
        <Cantidad valor={cant} min={0} max={6} onCambio={setCant} etiqueta="entradas" />
        <Insignia variante="verificado">Lugar verificado</Insignia>
      </div>

      <div style={{ display: 'grid', gap: 12, maxWidth: 360 }}>
        <FilaAccion titulo="Armá tu primera salida" texto="Elegí un evento y sumá amigos." to="/buscar" />
        <FilaAccion titulo="Encontrá a tu gente" texto="Seguí a tus amigos y mirá a dónde van." to="/amigos" />
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        <SeccionCabecera titulo="Íconos" subtitulo={`${Object.keys(ICONOS).length} dibujos locales`} />
        <ul
          aria-label="Set de íconos"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))', gap: 8, margin: 0, padding: 0, listStyle: 'none' }}
        >
          {Object.keys(ICONOS).map((nombre) => (
            <li key={nombre} style={{ display: 'grid', justifyItems: 'center', gap: 6, padding: '10px 4px', borderRadius: 8, background: 'var(--elevado)', fontSize: 11, textAlign: 'center', overflowWrap: 'anywhere' }}>
              <Icono nombre={nombre} tamanio={26} />
              <span style={{ color: 'var(--tinta-suave)' }}>{nombre}</span>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        <SeccionCabecera titulo="Páginas" subtitulo="Segmentado, cabecera, pasos y estados" />
        <CabeceraPagina titulo="Título de página" subtitulo="Una línea que explica la página" volverA="/" acciones={<Boton variante="primario">Acción</Boton>} />
        <Segmentado
          etiqueta="Conexiones"
          valor={vista}
          onCambio={setVista}
          opciones={[{ valor: 'buscar', etiqueta: 'Buscar' }, { valor: 'seguidores', etiqueta: 'Seguidores' }, { valor: 'seguidos', etiqueta: 'Seguidos' }]}
        />
        <Pasos pasos={['Orden', 'Envío', 'Confirmación', 'Pago']} actual={paso} />
        <div style={{ display: 'flex', gap: 8 }}>
          <Boton onClick={() => setPaso((p) => Math.max(0, p - 1))}>Anterior</Boton>
          <Boton onClick={() => setPaso((p) => Math.min(3, p + 1))}>Siguiente</Boton>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        <SeccionCabecera titulo="Social" subtitulo="Avatar, filas de usuario y seguir" />
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <Avatar nombre="Ana Pérez" tamanio="xs" />
          <Avatar nombre="Ana Pérez" tamanio="sm" />
          <Avatar nombre="Ana Pérez" tamanio="md" />
          <Avatar nombre="Ana Pérez" tamanio="lg" />
          <Avatar tamanio="md" />
          <Avatar src="/img/paletaenverde.png" nombre="Rumble" tamanio="md" />
        </div>
        <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
          <FilaUsuario nombre="Ana Pérez" username="ana" to="/perfil/ana" accion={<BotonSeguir estado={seguir} nombre="Ana" onSeguir={() => setSeguir('siguiendo')} onDejarDeSeguir={() => setSeguir('seguir')} />} />
          <FilaUsuario nombre="Luis Gómez" username="luis" accion={<BotonSeguir estado="solicitado" nombre="Luis" />} />
          <FilaUsuario nombre="Marta" username="marta" accion={<BotonSeguir estado="cargando" nombre="Marta" />} />
        </div>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        <SeccionCabecera titulo="Feedback" subtitulo="Avisos, alertas y confirmaciones" />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Boton onClick={() => avisar({ tipo: 'exito', texto: 'Evento guardado.' })}>Aviso de éxito</Boton>
          <Boton onClick={() => avisar({ tipo: 'error', texto: 'No pudimos guardar el evento. Probá de nuevo.', accion: { texto: 'Reintentar', onClick: () => {} } })}>Aviso de error</Boton>
          <Boton variante="peligro" onClick={() => confirmar({ titulo: 'Eliminar evento', mensaje: 'Esta acción no se puede deshacer.', textoConfirmar: 'Eliminar', destructivo: true })}>Confirmación</Boton>
        </div>
        <Alerta variante="info" titulo="Para tener en cuenta">Las entradas se acreditan al instante.</Alerta>
        <Alerta variante="exito">Tu perfil se actualizó.</Alerta>
        <Alerta variante="advertencia">Quedan pocas entradas.</Alerta>
        <Alerta variante="error" accion={{ texto: 'Reintentar', onClick: () => {} }}>No pudimos cargar tus eventos.</Alerta>
      </div>

      <div style={{ display: 'grid', gap: 16 }}>
        <SeccionCabecera titulo="Estados" subtitulo="Carga y vacío" />
        <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
          <Spinner tamanio="sm" />
          <Spinner />
          <Spinner tamanio="lg" etiqueta="Cargando amigos…" mostrarEtiqueta />
        </div>
        <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
          <Esqueleto variante="fila" lineas={2} />
          <Esqueleto variante="texto" lineas={3} />
        </div>
        <EstadoVacio icono="carrito-vacio" texto="Tu carrito está vacío" accion={{ texto: 'Buscar eventos', to: '/buscar' }} />
        <PerfilBloqueado nombre="Ana" accion={{ texto: 'Solicitar seguir', onClick: () => {}, variante: 'secundario' }} />
      </div>

      <div style={{ position: 'relative', width: 180, height: 180, borderRadius: 6, overflow: 'hidden', background: 'var(--elevado-hover)' }}>
        <ChipFecha fecha="2026-09-20T22:00:00" hoy={new Date(2026, 8, 14)} />
      </div>
    </div>
  )
}

export default DevUi
