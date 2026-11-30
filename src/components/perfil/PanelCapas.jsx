import { useState } from 'react'
import { useReordenable } from '../../hooks/useReordenable'
import { FUENTES, MARCOS, limitesCapa } from '../../utils/capasFoto'
import { anotarReciente, leerRecientes, paquetes, resolverSticker } from '../../utils/stickersFoto'
import { fototecaTextos } from '../../utils/textos'
import AsaArrastre from '../ui/AsaArrastre'
import Boton from '../ui/Boton'
import Campo from '../ui/Campo'
import CampoPildora from '../ui/CampoPildora'
import Icono from '../ui/Icono'
import Segmentado from '../ui/Segmentado'
import Switch from '../ui/Switch'
import { Rango, Tarjeta } from './ControlesEditor'

const T = fototecaTextos.editor
const C = T.capas

const COLORES = [
  { nombre: 'blanco', valor: '#ffffff' },
  { nombre: 'negro', valor: '#111111' },
  { nombre: 'amarillo', valor: '#ffd23f' },
  { nombre: 'rojo', valor: '#ff5d5d' },
  { nombre: 'rosa', valor: '#ff8fb1' },
  { nombre: 'celeste', valor: '#7dd3fc' },
  { nombre: 'verde', valor: '#3ddc84' },
  { nombre: 'violeta', valor: '#c084fc' },
]
const marcoEtiqueta = { ninguno: T.marcos.ninguno, fino: T.marcos.fino, grueso: T.marcos.grueso, polaroid: T.marcos.polaroid }

/** Rótulo corto de una capa: la primera línea del texto, el glifo del emoji o el nombre de la imagen. */
function resumen(capa) {
  if (capa.tipo !== 'sticker') return capa.texto.trim() ? capa.texto.split('\n')[0] : '…'
  const sticker = resolverSticker(capa.paquete, capa.stickerId)
  if (sticker?.tipo === 'emoji') return sticker.glifo
  return sticker?.etiqueta ?? '…'
}
const iconoCapa = (capa) => (capa.tipo === 'texto' ? 'T' : resolverSticker(capa.paquete, capa.stickerId)?.tipo === 'emoji' ? capa.stickerId : 'S')

/**
 * Lista de capas (texto y sticker): botón por capa, la elegida con `aria-pressed`, y un asa "⋮⋮" por fila para reordenar
 * arrastrando o con el teclado. El orden de la lista es el orden de apilado (la última queda arriba) y es el mismo en la
 * exportación.
 */
function ListaCapas({ capas, seleccionada, onSeleccionar, onReordenar }) {
  const reordenar = useReordenable({ cantidad: capas.length, alMover: onReordenar })
  if (capas.length === 0) return <p className="editor-foto__ayuda">{C.sinSeleccion}</p>
  return (
    <>
      <ul className="editor-foto__capas-lista" aria-label={C.lista}>
        {capas.map((capa, i) => (
          <li key={capa.id} ref={reordenar.refFila(i)} className="editor-foto__capa-fila" {...reordenar.estadoFila(i)}>
            <button
              type="button"
              className="editor-foto__capa-item"
              aria-pressed={capa.id === seleccionada}
              aria-label={C.capaN(i + 1, resumen(capa))}
              onClick={() => onSeleccionar(capa.id)}
            >
              <span aria-hidden="true">{iconoCapa(capa)}</span>
              <span aria-hidden="true" className="editor-foto__capa-texto">
                {resumen(capa)}
              </span>
            </button>
            <AsaArrastre etiqueta={C.reordenar(i + 1, resumen(capa))} {...reordenar.propsAsa(i)} />
          </li>
        ))}
      </ul>
      <p role="status" className="editor-foto__solo-lectores">
        {reordenar.anuncio}
      </p>
    </>
  )
}

/** Controles comunes a la capa elegida: tamaño, giro (emoji), opacidad y eliminar. */
function ControlesCapa({ capa, onCambiar, onEliminar, completa }) {
  const cambiar = (cambios, clave) => onCambiar(capa.id, cambios, clave)
  return (
    <>
      <Rango etiqueta={C.tamano} valor={Math.round(capa.tam * 100)} min={2} max={60} paso={1} neutro={capa.tipo === 'sticker' ? 20 : 8} onCambio={(v) => cambiar({ tam: v / 100 }, 'capa-tam')} formato={(v) => `${v}`} />
      {!completa && <Rango etiqueta={C.rotacion} valor={Math.round(capa.rotacion)} min={-180} max={180} paso={1} neutro={0} onCambio={(v) => cambiar({ rotacion: v }, 'capa-rot')} formato={(v) => `${v}°`} />}
      <Rango etiqueta={C.opacidad} valor={Math.round(capa.opacidad * 100)} min={0} max={100} paso={1} neutro={100} onCambio={(v) => cambiar({ opacidad: v / 100 }, 'capa-opacidad')} formato={(v) => `${v}%`} />
      <Boton variante="fantasma" className="editor-foto__eliminar-capa" onClick={() => onEliminar(capa.id)}>
        <Icono nombre="papelera" />
        {C.eliminar}
      </Boton>
    </>
  )
}

/** Tarjeta "Capas": lista única de textos y emoji (la elegida con `aria-pressed`); se ve con Texto y con Emoji. */
export function TarjetaCapas({ activa, capas, seleccionada, onSeleccionar, onReordenar }) {
  return (
    <Tarjeta id="editor-foto-capas" grupo="capas" activa={activa} creativa editada={capas.length > 0} nombre={C.lista}>
      <ListaCapas capas={capas} seleccionada={seleccionada} onSeleccionar={onSeleccionar} onReordenar={onReordenar} />
    </Tarjeta>
  )
}

/** Tarjeta "Texto": agregar, lista de capas y todas las opciones de la capa de texto elegida. */
export function TarjetaTexto({ activa, capas, seleccionada, onAgregar, onCambiar, onEliminar }) {
  const capa = capas.find((c) => c.id === seleccionada && c.tipo === 'texto')
  const cambiar = (cambios, clave) => onCambiar(capa.id, cambios, clave)
  return (
    <Tarjeta id="editor-foto-texto" grupo="texto" activa={activa} creativa nombre={T.texto}>
      <p className="editor-foto__ayuda">{C.ayuda}</p>
      <Boton variante="secundario" onClick={onAgregar}>
        <Icono nombre="mas" />
        {C.agregar}
      </Boton>
      {capa && (
        <div className="editor-foto__opciones-capa">
          <CampoPildora etiqueta={C.contenido} value={capa.texto} maxLength={120} contadorDesde={100} permiteSalto onChange={(e) => cambiar({ texto: e.target.value }, 'capa-texto')} />
          <Campo as="select" etiqueta={C.fuente} value={capa.fuente} onChange={(e) => cambiar({ fuente: e.target.value })}>
            {FUENTES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.etiqueta}
              </option>
            ))}
          </Campo>
          <div className="editor-foto__fila-doble">
            <Campo as="select" etiqueta={C.grosor} value={capa.peso} onChange={(e) => cambiar({ peso: Number(e.target.value) })}>
              {Object.entries(C.grosores).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Campo>
            <Campo as="select" etiqueta={C.alineacion} value={capa.alineacion} onChange={(e) => cambiar({ alineacion: e.target.value })}>
              {Object.entries(C.alineaciones).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </Campo>
          </div>
          <div className="editor-foto__colores" role="group" aria-label={C.color}>
            {COLORES.map((c) => (
              <button
                key={c.valor}
                type="button"
                className="editor-foto__color"
                style={{ '--muestra': c.valor }}
                aria-label={C.colorElegir(c.nombre)}
                title={c.nombre}
                aria-pressed={capa.color.toLowerCase() === c.valor}
                onClick={() => cambiar({ color: c.valor })}
              />
            ))}
            <input
              type="color"
              className="editor-foto__color-libre"
              aria-label={C.colorPersonalizado}
              value={capa.color}
              onInput={(e) => cambiar({ color: e.target.value }, 'capa-color')}
              onChange={(e) => cambiar({ color: e.target.value }, 'capa-color')}
            />
          </div>
          <ControlesCapa capa={capa} onCambiar={onCambiar} onEliminar={onEliminar} completa />
          <Rango etiqueta={C.espaciado} valor={capa.espaciado} min={-5} max={40} paso={1} neutro={0} onCambio={(v) => cambiar({ espaciado: v }, 'capa-espaciado')} />
          <div className="editor-foto__fila-switch">
            <span>{C.fondo}</span>
            <Switch marcado={capa.fondo.activo} etiqueta={C.fondo} onCambio={(v) => cambiar({ fondo: { ...capa.fondo, activo: v } })} />
          </div>
          {capa.fondo.activo && (
            <Rango etiqueta={C.opacidadFondo} valor={Math.round(capa.fondo.opacidad * 100)} min={0} max={100} paso={1} neutro={55} onCambio={(v) => cambiar({ fondo: { ...capa.fondo, opacidad: v / 100 } }, 'capa-fondo')} formato={(v) => `${v}%`} />
          )}
          <div className="editor-foto__fila-switch">
            <span>{C.sombra}</span>
            <Switch marcado={capa.sombra} etiqueta={C.sombra} onCambio={(v) => cambiar({ sombra: v })} />
          </div>
        </div>
      )}
    </Tarjeta>
  )
}

/** Botón de un sticker de la cuadrícula: glifo de emoji o imagen con transparencia. */
function BotonSticker({ paquete, item, etiqueta, onAgregar }) {
  const sticker = resolverSticker(paquete.id, item.id)
  return (
    <button type="button" className="editor-foto__sticker" aria-label={etiqueta} title={item.etiqueta} onClick={() => onAgregar(paquete.id, item.id)}>
      {sticker?.tipo === 'imagen' ? <img src={sticker.url} alt="" draggable="false" /> : <span aria-hidden="true">{item.id}</span>}
    </button>
  )
}

/**
 * Tarjeta "Stickers": pestañas por paquete (hoy solo "Emojis"; un catálogo de imágenes suma más con `registrarPaquete`),
 * fila de recientes (en `localStorage`) y las opciones básicas del sticker elegido.
 */
export function TarjetaStickers({ activa, capas, seleccionada, onAgregar, onCambiar, onEliminar }) {
  const lista = paquetes()
  const [paqueteId, setPaqueteId] = useState(lista[0].id)
  const [recientes, setRecientes] = useState(leerRecientes)
  const capa = capas.find((c) => c.id === seleccionada && c.tipo === 'sticker')
  const paquete = lista.find((p) => p.id === paqueteId) ?? lista[0]
  const agregar = (paqueteDe, stickerId) => {
    setRecientes(anotarReciente(paqueteDe, stickerId))
    onAgregar(paqueteDe, stickerId)
  }
  const nombreDe = (paqueteDe, stickerId) => {
    const sticker = resolverSticker(paqueteDe, stickerId)
    return sticker?.tipo === 'emoji' ? sticker.glifo : (sticker?.etiqueta ?? stickerId)
  }
  const visibles = recientes.filter((r) => resolverSticker(r.paquete, r.stickerId))
  return (
    <Tarjeta id="editor-foto-stickers" grupo="stickers" activa={activa} creativa nombre={T.stickersTitulo}>
      <p className="editor-foto__ayuda">{T.stickersPanel.ayuda}</p>
      <Segmentado opciones={lista.map((p) => ({ valor: p.id, etiqueta: p.etiqueta }))} valor={paquete.id} onCambio={setPaqueteId} etiqueta={T.stickersPanel.paquetes} />
      {visibles.length > 0 && (
        <div className="editor-foto__recientes" role="group" aria-label={T.stickersPanel.recientes}>
          {visibles.map((r) => (
            <BotonSticker key={`${r.paquete}:${r.stickerId}`} paquete={{ id: r.paquete }} item={{ id: r.stickerId, etiqueta: nombreDe(r.paquete, r.stickerId) }} etiqueta={T.stickersPanel.agregarReciente(nombreDe(r.paquete, r.stickerId))} onAgregar={agregar} />
          ))}
        </div>
      )}
      <div className="editor-foto__stickers" role="tabpanel" aria-label={paquete.etiqueta}>
        {paquete.items.map((item) => (
          <BotonSticker key={item.id} paquete={paquete} item={item} etiqueta={T.stickersPanel.agregar(nombreDe(paquete.id, item.id))} onAgregar={agregar} />
        ))}
      </div>
      {capa && <ControlesCapa capa={capa} onCambiar={onCambiar} onEliminar={onEliminar} />}
    </Tarjeta>
  )
}

/** Tarjeta "Marco": ninguno, fino, grueso y polaroid. */
export function TarjetaMarco({ activa, marco, onElegir }) {
  return (
    <Tarjeta id="editor-foto-marco" grupo="marco" activa={activa} creativa editada={marco !== 'ninguno'} nombre={T.decoMarco}>
      <div className="editor-foto__marcos">
        {MARCOS.map((m) => (
          <button key={m} type="button" className="editor-foto__marco-opcion" aria-pressed={marco === m} onClick={() => onElegir(m)}>
            {marcoEtiqueta[m]}
          </button>
        ))}
      </div>
    </Tarjeta>
  )
}

/** Resolución de la vista previa de las capas: la caja se ubica en % del marco (las capas son relativas a él). */
const VISTA = { ancho: 540, alto: 675 }

/**
 * Caja de la capa elegida sobre el marco: se arrastra para mover, tiene una esquina para tamaño y giro y se opera con
 * el teclado (flechas, + y -, corchetes, Suprimir). `medir` es el mismo que usa el dibujo, para que la caja coincida.
 */
export function CajaCapa({ capa, medir, imagenes, onPresionar, onMover, onSoltar, onTeclear, onAsa }) {
  const l = limitesCapa(capa, VISTA, (texto, tam) => medir(texto, tam, capa), imagenes)
  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={C.caja(resumen(capa))}
      className="editor-foto__caja-capa"
      style={{
        left: `${(l.x / VISTA.ancho) * 100}%`,
        top: `${(l.y / VISTA.alto) * 100}%`,
        width: `${(l.ancho / VISTA.ancho) * 100}%`,
        height: `${(l.alto / VISTA.alto) * 100}%`,
        transform: `translate(-50%, -50%) rotate(${capa.rotacion}deg)`,
      }}
      onPointerDown={onPresionar}
      onPointerMove={onMover}
      onPointerUp={onSoltar}
      onPointerCancel={onSoltar}
      onKeyDown={onTeclear}
    >
      <button
        type="button"
        className="editor-foto__asa-capa"
        aria-label={C.asaEscala}
        tabIndex={-1}
        onPointerDown={onAsa.presionar}
        onPointerMove={onAsa.mover}
        onPointerUp={onAsa.soltar}
        onPointerCancel={onAsa.soltar}
      />
    </div>
  )
}
