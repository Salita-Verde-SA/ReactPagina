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

/** Página de muestra de componentes `ui-`. Solo se registra en desarrollo (`/dev/ui`). */
function DevUi() {
  const [tipo, setTipo] = useState('todo')
  const [genero, setGenero] = useState('techno')
  const [tema, setTema] = useState(true)
  const [cant, setCant] = useState(2)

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

      <div style={{ position: 'relative', width: 180, height: 180, borderRadius: 6, overflow: 'hidden', background: 'var(--elevado-hover)' }}>
        <ChipFecha fecha="2026-09-20T22:00:00" hoy={new Date(2026, 8, 14)} />
      </div>
    </div>
  )
}

export default DevUi
