import { useState } from 'react'
import { MAX_TIPOS, tipoEntradaNuevo, tipoPreventa } from '../../utils/asistenteEvento'
import { asistenteEvento } from '../../utils/textos'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import Icono from '../ui/Icono'
import Segmentado from '../ui/Segmentado'
import Switch from '../ui/Switch'

const T = asistenteEvento.entradas
let contador = 0
const nuevoId = () => `tipo-nuevo-${(contador += 1)}`

function FilaSwitch({ etiqueta, marcado, onCambio, children }) {
  return (
    <div className="ae-switch">
      <div>
        <strong>{etiqueta}</strong>
      </div>
      <Switch etiqueta={etiqueta} marcado={marcado} onCambio={onCambio} />
      {children}
    </div>
  )
}

/** Un tipo de entrada: nombre, precio, cupo, máximo por compra, descripción y ventana de venta plegable. */
function TipoEditable({ tipo, indice, errores, cambiar, quitar, solo }) {
  const [conVentana, setConVentana] = useState(Boolean(tipo.ventaDesde || tipo.ventaHasta))
  const e = (campo) => errores[`tipos.${indice}.${campo}`]
  const poner = (campo) => (ev) => cambiar({ [campo]: ev.target.value })
  return (
    <li className="ae-tipo">
      <div className="ae-tipo__cabecera">
        <strong>{T.tipoN(indice + 1)}</strong>
        <BotonCircular etiqueta={T.quitar(indice + 1)} icono="papelera" tamanio="sm" className="ui-circular--plano" onClick={quitar} disabled={solo && false} />
      </div>
      <div className="ae-fila">
        <Campo etiqueta={T.tipoNombre} id={`campo-tipos.${indice}.nombre`} value={tipo.nombre} maxLength={60} error={e('nombre')} onChange={poner('nombre')} />
        <Campo etiqueta={T.tipoPrecio} id={`campo-tipos.${indice}.precio`} type="number" inputMode="decimal" min="0" step="0.01" value={tipo.precio} error={e('precio')} onChange={poner('precio')} />
      </div>
      <div className="ae-fila">
        <Campo etiqueta={T.tipoCupo} id={`campo-tipos.${indice}.cupo`} type="number" min="1" step="1" value={tipo.cupo} error={e('cupo')} onChange={poner('cupo')} />
        <Campo etiqueta={T.tipoMaximo} id={`campo-tipos.${indice}.maximoPorCompra`} type="number" min="1" max="20" step="1" placeholder="10" value={tipo.maximoPorCompra} error={e('maximoPorCompra')} onChange={poner('maximoPorCompra')} />
      </div>
      <Campo etiqueta={T.tipoDescripcion} id={`campo-tipos.${indice}.descripcion`} value={tipo.descripcion} maxLength={120} error={e('descripcion')} onChange={poner('descripcion')} />
      {conVentana ? (
        <div className="ae-ventana">
          <div className="ae-fila">
            <Campo etiqueta={T.ventaDesde} id={`campo-tipos.${indice}.ventaDesde`} type="datetime-local" value={tipo.ventaDesde} error={e('ventaDesde')} onChange={poner('ventaDesde')} />
            <Campo etiqueta={T.ventaHasta} id={`campo-tipos.${indice}.ventaHasta`} type="datetime-local" value={tipo.ventaHasta} error={e('ventaHasta')} onChange={poner('ventaHasta')} />
          </div>
          <button
            type="button"
            className="ae-enlace"
            onClick={() => {
              setConVentana(false)
              cambiar({ ventaDesde: '', ventaHasta: '' })
            }}
          >
            {T.quitarVentana}
          </button>
        </div>
      ) : (
        <button type="button" className="ae-enlace" onClick={() => setConVentana(true)}>
          {T.agregarVentana}
        </button>
      )}
    </li>
  )
}

/** Paso 3: "Gratis | Con entrada", tipos de entrada como talones editables y un bloque plegable de más opciones. */
function PasoEntradas({ estado, errores, cambiar }) {
  const llenos = estado.tipos.length >= MAX_TIPOS
  const cambiarTipo = (i, cambios) => cambiar({ tipos: estado.tipos.map((t, j) => (j === i ? { ...t, ...cambios } : t)) })
  const agregar = (tipo) => cambiar({ tipos: [...estado.tipos, tipo] })

  const elegirModo = (valor) => {
    const cobra = valor === 'entrada'
    cambiar({ cobraEntrada: cobra, tipos: cobra && estado.tipos.length === 0 ? [tipoEntradaNuevo(nuevoId())] : estado.tipos })
  }

  return (
    <section className="ae-paso" aria-labelledby="ae-entradas-titulo">
      <header className="ae-paso__cabecera">
        <h2 id="ae-entradas-titulo">{T.titulo}</h2>
      </header>
      <Segmentado
        etiqueta={T.modo}
        valor={estado.cobraEntrada ? 'entrada' : 'gratis'}
        onCambio={elegirModo}
        opciones={[
          { valor: 'gratis', etiqueta: T.gratis },
          { valor: 'entrada', etiqueta: T.conEntrada },
        ]}
      />

      {estado.cobraEntrada ? (
        <>
          {errores.tipos && <p className="ui-campo-error" id="campo-tipos">{errores.tipos}</p>}
          <ul className="ae-tipos">
            {estado.tipos.map((tipo, i) => (
              <TipoEditable
                key={tipo.id}
                tipo={tipo}
                indice={i}
                errores={errores}
                cambiar={(cambios) => cambiarTipo(i, cambios)}
                quitar={() => cambiar({ tipos: estado.tipos.filter((_, j) => j !== i) })}
              />
            ))}
          </ul>
          <div className="ae-acciones-tipos">
            <Boton variante="secundario" disabled={llenos} onClick={() => agregar(tipoEntradaNuevo(nuevoId()))}>
              <Icono nombre="mas" /> {T.agregar}
            </Boton>
            <Boton variante="secundario" disabled={llenos} onClick={() => agregar(tipoPreventa(nuevoId(), estado))}>
              <Icono nombre="mas" /> {T.agregarPreventa}
            </Boton>
          </div>
          {llenos && <p className="ae-ayuda">{T.maximoTipos}</p>}
        </>
      ) : null}

      <Campo
        etiqueta={T.cupoTotal}
        id="campo-cupoTotal"
        type="number"
        min="1"
        step="1"
        value={estado.cupoTotal}
        error={errores.cupoTotal}
        onChange={(e) => cambiar({ cupoTotal: e.target.value })}
      />
      <p className="ae-ayuda">{T.cupoAyuda}</p>

      <details className="ae-mas">
        <summary>{T.masOpciones}</summary>
        <FilaSwitch etiqueta={T.verificarEdad} marcado={estado.verificacionEdad} onCambio={(v) => cambiar({ verificacionEdad: v })} />
        {estado.verificacionEdad && (
          <Campo etiqueta={T.edadMinima} id="campo-edadMinima" type="number" min="1" value={estado.edadMinima} error={errores.edadMinima} onChange={(e) => cambiar({ edadMinima: e.target.value })} />
        )}
        <FilaSwitch etiqueta={T.accesible} marcado={estado.esAccesible} onCambio={(v) => cambiar({ esAccesible: v })} />
        <Campo etiqueta={T.contacto} id="campo-contactoPublico" maxLength={200} value={estado.contactoPublico} onChange={(e) => cambiar({ contactoPublico: e.target.value })} />
        <p className="ae-ayuda">{T.contactoAyuda}</p>
        <FilaSwitch etiqueta={T.colaboradores} marcado={estado.tieneColaboradores} onCambio={(v) => cambiar({ tieneColaboradores: v })} />
        {estado.tieneColaboradores && (
          <Campo etiqueta={T.colaboradoresNombres} id="campo-colaboradoresTexto" maxLength={500} value={estado.colaboradoresTexto} onChange={(e) => cambiar({ colaboradoresTexto: e.target.value })} />
        )}
        <Campo etiqueta={T.capacidad} id="campo-capacidad" type="number" min="1" value={estado.capacidad} onChange={(e) => cambiar({ capacidad: e.target.value })} />
        {estado.cobraEntrada && (
          <>
            <FilaSwitch etiqueta={T.mercadoPago} marcado={estado.aceptaMercadoPago} onCambio={(v) => cambiar({ aceptaMercadoPago: v })} />
            <FilaSwitch etiqueta={T.qrUnico} marcado={estado.generaQrUnico} onCambio={(v) => cambiar({ generaQrUnico: v })} />
          </>
        )}
      </details>
    </section>
  )
}

export default PasoEntradas
