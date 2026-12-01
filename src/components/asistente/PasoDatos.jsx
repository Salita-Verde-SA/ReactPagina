import { LOCALIDADES } from '../../utils/localidades'
import { asistenteEvento } from '../../utils/textos'
import Campo from '../ui/Campo'
import Icono from '../ui/Icono'
import Switch from '../ui/Switch'
import SelectorGeneros from './SelectorGeneros'

const T = asistenteEvento.datos

/**
 * Paso 2: título, fecha y hora, descripción, lugar (selector solo con más de un lugar verificado), géneros y ubicación.
 * La ubicación viene del lugar como dato ("Verificada" o "Pendiente de verificación"); "Otra ubicación" despliega la
 * dirección. Nunca se pide un enlace de mapa.
 */
function PasoDatos({ estado, errores, lugar, lugaresVerificados, cambiar, alElegirLugar }) {
  const verificada = Boolean(lugar?.ubicacionVerificada)
  const direccionLugar = lugar?.direccionNormalizada && verificada ? lugar.direccionNormalizada : lugar?.direccion

  return (
    <section className="ae-paso" aria-labelledby="ae-datos-titulo">
      <header className="ae-paso__cabecera">
        <h2 id="ae-datos-titulo">{T.titulo}</h2>
      </header>

      <Campo etiqueta={T.nombre} id="campo-titulo" value={estado.titulo} maxLength={150} error={errores.titulo} onChange={(e) => cambiar({ titulo: e.target.value })} autoComplete="off" />
      <div className="ae-fila">
        <Campo etiqueta={T.fecha} id="campo-fecha" type="date" value={estado.fecha} error={errores.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />
        <Campo etiqueta={T.hora} id="campo-hora" type="time" value={estado.hora} error={errores.hora} onChange={(e) => cambiar({ hora: e.target.value })} />
      </div>
      <Campo etiqueta={T.descripcion} id="campo-descripcion" as="textarea" rows={4} maxLength={5000} value={estado.descripcion} onChange={(e) => cambiar({ descripcion: e.target.value })} />

      {lugaresVerificados.length > 1 ? (
        <Campo etiqueta={T.lugar} id="campo-lugarId" as="select" value={estado.lugarId} error={errores.lugarId} onChange={(e) => alElegirLugar(e.target.value)}>
          {lugaresVerificados.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nombre}
            </option>
          ))}
        </Campo>
      ) : (
        lugar && (
          <p className="ae-lugar">
            <Icono nombre="pin" /> <strong>{lugar.nombre}</strong>
          </p>
        )
      )}

      <SelectorGeneros tipoLugar={lugar?.tipo} valor={estado.generos} onCambio={(generos) => cambiar({ generos })} />
      {errores.generos && <p className="ui-campo-error" id="campo-generos">{errores.generos}</p>}

      <div className="ae-ubicacion">
        <h3>{T.ubicacion}</h3>
        {!estado.ubicacionPropia && (
          <p className="ae-ubicacion__dato">
            <Icono nombre="pin" />
            <span>{direccionLugar || T.sinDireccion}</span>
            {direccionLugar && <span className={`ae-sello${verificada ? ' ae-sello--ok' : ''}`}>{verificada ? T.verificada : T.pendiente}</span>}
          </p>
        )}
        <div className="ae-switch">
          <div>
            <strong>{T.otraUbicacion}</strong>
            <span>{T.otraUbicacionAyuda}</span>
          </div>
          <Switch etiqueta={T.otraUbicacion} marcado={estado.ubicacionPropia} onCambio={(v) => cambiar({ ubicacionPropia: v })} />
        </div>
        {estado.ubicacionPropia && (
          <div className="ae-fila">
            <Campo etiqueta={T.direccionPropia} id="campo-direccion" value={estado.direccion} maxLength={200} error={errores.direccion} onChange={(e) => cambiar({ direccion: e.target.value })} />
            <Campo etiqueta={T.localidad} id="campo-localidad" as="select" value={estado.localidad} onChange={(e) => cambiar({ localidad: e.target.value })}>
              <option value="">{lugar?.localidad ? 'La del lugar' : 'Elegí una localidad'}</option>
              {LOCALIDADES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre}
                </option>
              ))}
            </Campo>
          </div>
        )}
      </div>
    </section>
  )
}

export default PasoDatos
