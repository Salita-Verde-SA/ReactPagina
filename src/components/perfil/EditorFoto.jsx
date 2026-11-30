import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogo } from '../../hooks/useDialogo'
import {
  AJUSTE_MAXIMO,
  FILTROS,
  ZOOM_MAXIMO,
  dimensionesGiradas,
  espejar,
  estadoInicial,
  filtroCss,
  girar,
  hayCambios,
  matrizExportacion,
  matrizVista,
  mover,
  normalizarRecorte,
  rectRecorte,
} from '../../utils/edicionFoto'
import { deshacer, historialNuevo, puedeDeshacer, puedeRehacer, registrar, rehacer } from '../../utils/historialEdicion'
import { abrirImagen, exportarFoto } from '../../utils/imagenFototeca'
import { fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import Campo from '../ui/Campo'
import Icono from '../ui/Icono'
import Spinner from '../ui/Spinner'
import '../../css/paginas/editorFoto.css'

const T = fototecaTextos.editor
const LADO_VISTA = 900
const PASO = 0.01
const PASO_GRANDE = 0.05
const PASO_ZOOM = 0.1
const LEYENDA_MAXIMA = 140
const MINIATURA = { ancho: 56, alto: 70 }
const RESULTADO = { ancho: 192, alto: 240 }

/** Herramientas de la barra. `tipo`: `modo` (cambia la tarjeta activa), `accion` (aplica al instante). */
const BARRA = [
  { id: 'mover', etiqueta: T.mover, icono: 'mover', tipo: 'modo' },
  { id: 'recortar', etiqueta: T.recortar, icono: 'recortar', tipo: 'modo' },
  { id: 'girar', etiqueta: T.girar, icono: 'rotar-der', tipo: 'accion' },
  { id: 'espejar', etiqueta: T.espejar, icono: 'espejo', tipo: 'accion' },
  { id: 'ajustes', etiqueta: T.ajustes, icono: 'ajustes', tipo: 'modo' },
  { id: 'filtros', etiqueta: T.filtros, icono: 'varita', tipo: 'modo' },
  { id: 'deshacer', etiqueta: T.deshacer, icono: 'deshacer', tipo: 'accion' },
  { id: 'rehacer', etiqueta: T.rehacer, icono: 'rehacer', tipo: 'accion' },
]
const AJUSTES = [
  { clave: 'brillo', etiqueta: T.brillo },
  { clave: 'contraste', etiqueta: T.contraste },
  { clave: 'saturacion', etiqueta: T.saturacion },
]
const ESQUINAS = [
  { id: 'nw', lado: -1 },
  { id: 'ne', lado: 1 },
  { id: 'sw', lado: -1 },
  { id: 'se', lado: 1 },
]

/** Control deslizante con su valor a la derecha; pista fina, todo con nombre accesible. */
function Rango({ etiqueta, valor, min, max, paso, onCambio, formato = (v) => v }) {
  return (
    <label className="editor-foto__rango">
      <span className="editor-foto__rango-cabecera">
        <span>{etiqueta}</span>
        <output>{formato(valor)}</output>
      </span>
      <input type="range" aria-label={etiqueta} min={min} max={max} step={paso} value={valor} onChange={(e) => onCambio(Number(e.target.value))} />
    </label>
  )
}

/** Dibuja el resultado (recorte 4:5 con giro, espejo y filtro) de `bitmap` en un lienzo de `ancho`×`alto`. */
function LienzoResultado({ bitmap, estado, ancho, alto, className = '', ...resto }) {
  const ref = useRef(null)
  const filtro = filtroCss(estado)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    canvas.width = ancho
    canvas.height = alto
    const contexto = canvas.getContext('2d')
    if (!contexto) return
    contexto.imageSmoothingQuality = 'high'
    contexto.filter = filtro
    contexto.setTransform(...matrizExportacion(bitmap.width, bitmap.height, estado, { ancho, alto }))
    contexto.drawImage(bitmap, 0, 0)
  }, [bitmap, estado, ancho, alto, filtro])
  return <canvas ref={ref} className={className} {...resto} />
}

/** Miniatura del lote: usa una URL de objeto del archivo y la libera al desmontar. */
function MiniaturaLote({ archivo }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    if (typeof URL === 'undefined' || !URL.createObjectURL || !(archivo instanceof Blob)) return undefined
    const creada = URL.createObjectURL(archivo)
    setUrl(creada)
    return () => URL.revokeObjectURL?.(creada)
  }, [archivo])
  return url ? <img src={url} alt="" draggable="false" /> : <span className="editor-foto__lote-vacia" aria-hidden="true" />
}

/**
 * Editor de fotos de la Fototeca, a pantalla completa (diálogo modal). Escritorio (≥ 1024 px): lote a la izquierda,
 * escenario con el marco 4:5 al centro (barra flotante de vidrio abajo) y tarjetas de la herramienta a la derecha con
 * el botón primario al pie. Móvil: lote en una tira, escenario arriba, barra en una fila, tarjeta de la herramienta
 * activa y botón primario fijo abajo. Sin dependencias: `canvas` + funciones puras (`utils/edicionFoto`,
 * `utils/historialEdicion`). Recorte bloqueado en 4:5 (se mueve arrastrando o con flechas; se acerca con el control, las
 * esquinas o + y -); giro de 90°, espejo, ajustes de -50 a +50, filtros y deshacer/rehacer. Siempre exporta 1080×1350.
 *
 * `fuente`: `File`/`Blob` o URL de una foto ya subida (se baja con la sesión). `lote`/`indiceLote` (opcionales) muestran
 * las fotos de la tanda; `onAgregar(files)` agrega más. `onConfirmar({ archivo, leyenda })` recibe el resultado;
 * `permitirSaltar` suma "Saltar edición" (recorte centrado sin ajustes).
 */
function EditorFoto({
  fuente,
  nombre = 'foto',
  leyendaInicial = '',
  titulo = T.titulo,
  accion = T.subir,
  permitirSaltar = false,
  lote = null,
  indiceLote = 0,
  onAgregar,
  onConfirmar,
  onCerrar,
}) {
  const dialogo = useDialogo(true, onCerrar, { focoInicial: 'contenedor' })
  const [bitmap, setBitmap] = useState(null)
  const [errorAbrir, setErrorAbrir] = useState(false)
  const [historial, setHistorial] = useState(() => historialNuevo(estadoInicial()))
  const [herramienta, setHerramienta] = useState('mover')
  const [leyenda, setLeyenda] = useState(leyendaInicial ?? '')
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const lienzo = useRef(null)
  const escenario = useRef(null)
  const barra = useRef(null)
  const entrada = useRef(null)
  const arrastre = useRef(null)
  const estado = historial.presente

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    let vigente = true
    let abierto = null
    ;(async () => {
      try {
        let blob = fuente
        if (typeof fuente === 'string') {
          const respuesta = await fetch(fuente, { credentials: 'include' })
          if (!respuesta.ok) throw new Error('no se pudo bajar')
          blob = await respuesta.blob()
        }
        abierto = await abrirImagen(blob)
        if (!vigente) {
          abierto.close?.()
          abierto = null
          return
        }
        setBitmap(abierto)
      } catch {
        if (vigente) setErrorAbrir(true)
      }
    })()
    return () => {
      vigente = false
      abierto?.close?.()
    }
  }, [fuente])

  const ancho = bitmap?.width ?? 0
  const alto = bitmap?.height ?? 0
  const girada = bitmap ? dimensionesGiradas(ancho, alto, estado.giro) : { ancho: 1, alto: 1 }
  const filtro = filtroCss(estado)

  // Vista previa en vivo: la imagen girada/espejada completa con el filtro; el marco se superpone con CSS.
  useEffect(() => {
    const canvas = lienzo.current
    if (!bitmap || !canvas) return
    const escala = Math.min(1, LADO_VISTA / Math.max(girada.ancho, girada.alto))
    canvas.width = Math.max(1, Math.round(girada.ancho * escala))
    canvas.height = Math.max(1, Math.round(girada.alto * escala))
    const contexto = canvas.getContext('2d')
    if (!contexto) return
    contexto.imageSmoothingQuality = 'high'
    contexto.filter = filtro
    contexto.setTransform(...matrizVista(ancho, alto, estado, escala))
    contexto.drawImage(bitmap, 0, 0)
  }, [bitmap, ancho, alto, girada.ancho, girada.alto, estado.giro, estado.espejo, filtro]) // eslint-disable-line react-hooks/exhaustive-deps

  const recorte = bitmap ? rectRecorte(ancho, alto, estado) : null

  /** Aplica un cambio al estado y lo anota en el historial (los cambios seguidos de una `clave` se agrupan). */
  const aplicar = (cambio, clave = null) =>
    setHistorial((h) => registrar(h, cambio(h.presente), { clave, ahora: Date.now() }))
  const moverFraccion = (dx, dy) => aplicar((e) => mover(ancho, alto, e, dx, dy), 'marco')
  const cambiarZoom = (zoom) =>
    aplicar(
      (e) => normalizarRecorte(ancho, alto, { ...e, zoom: Math.min(ZOOM_MAXIMO, Math.max(1, zoom)) }),
      'zoom'
    )

  const alPresionar = (e) => {
    arrastre.current = { tipo: 'marco', id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const alPresionarEsquina = (e, lado) => {
    e.stopPropagation()
    const caja = escenario.current?.getBoundingClientRect()
    const anchoPx = (caja?.width ?? 0) * (recorte.ancho / girada.ancho)
    arrastre.current = { tipo: 'esquina', id: e.pointerId, x: e.clientX, lado, anchoPx, zoom: estado.zoom }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const alArrastrar = (e) => {
    const a = arrastre.current
    const caja = escenario.current?.getBoundingClientRect()
    if (!a || a.id !== e.pointerId || !caja?.width) return
    if (a.tipo === 'esquina') {
      // Alejar la esquina del centro agranda el marco (menos zoom); acercarla lo achica (más zoom).
      const nuevoAncho = Math.max(1, a.anchoPx + a.lado * (e.clientX - a.x) * 2)
      cambiarZoom((a.zoom * a.anchoPx) / nuevoAncho)
      return
    }
    moverFraccion((e.clientX - a.x) / caja.width, (e.clientY - a.y) / caja.height)
    arrastre.current = { ...a, x: e.clientX, y: e.clientY }
  }
  const alSoltar = (e) => {
    if (arrastre.current?.id === e.pointerId) arrastre.current = null
  }
  const alTeclear = (e) => {
    const paso = e.shiftKey ? PASO_GRANDE : PASO
    const mueve = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key]
    if (mueve) {
      e.preventDefault()
      moverFraccion(...mueve)
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      cambiarZoom(estado.zoom + PASO_ZOOM)
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault()
      cambiarZoom(estado.zoom - PASO_ZOOM)
    }
  }

  const usarHerramienta = (id) => {
    if (id === 'girar') aplicar((e) => girar(e, 1))
    else if (id === 'espejar') aplicar(espejar)
    else if (id === 'deshacer') setHistorial(deshacer)
    else if (id === 'rehacer') setHistorial(rehacer)
    else setHerramienta(id)
  }
  const deshabilitada = (id) => !bitmap || (id === 'deshacer' && !puedeDeshacer(historial)) || (id === 'rehacer' && !puedeRehacer(historial))

  // Barra de herramientas (ARIA toolbar): Tab entra una vez, las flechas recorren los botones habilitados.
  const alTeclearBarra = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
    const botones = [...barra.current.querySelectorAll('button:not(:disabled)')]
    const actual = botones.indexOf(document.activeElement)
    if (actual === -1) return
    e.preventDefault()
    let destino = actual
    if (e.key === 'ArrowRight') destino = (actual + 1) % botones.length
    else if (e.key === 'ArrowLeft') destino = (actual - 1 + botones.length) % botones.length
    else if (e.key === 'Home') destino = 0
    else destino = botones.length - 1
    botones[destino].focus()
  }
  const [foco, setFoco] = useState('mover')

  const confirmar = async (estadoUsado) => {
    setProcesando(true)
    setError('')
    let archivo
    try {
      archivo = await exportarFoto(bitmap, estadoUsado, nombre)
    } catch {
      setError(T.errorExportar)
      setProcesando(false)
      return
    }
    try {
      await onConfirmar({ archivo, leyenda: leyenda.trim() })
    } catch (e) {
      setError(textoDeError(e, T.errorGuardar))
    } finally {
      setProcesando(false)
    }
  }

  const ajustar = (clave) => (valor) => aplicar((e) => ({ ...e, [clave]: valor }), clave)
  const enModoRecorte = herramienta === 'mover' || herramienta === 'recortar'

  let centro
  if (errorAbrir) {
    centro = (
      <div className="editor-foto__estado">
        <Alerta variante="error">{T.errorAbrir}</Alerta>
        <Boton variante="fantasma" onClick={onCerrar}>
          {T.cerrar}
        </Boton>
      </div>
    )
  } else if (!bitmap) {
    centro = (
      <div className="editor-foto__estado">
        <Spinner etiqueta={T.abriendo} mostrarEtiqueta />
      </div>
    )
  } else {
    centro = (
      <div
        ref={escenario}
        className="editor-foto__escenario"
        style={{ '--relacion': `${girada.ancho} / ${girada.alto}`, '--relacion-num': girada.ancho / girada.alto }}
      >
        <canvas ref={lienzo} className="editor-foto__lienzo" role="img" aria-label={T.vista} />
        <div
          role="group"
          tabIndex={0}
          aria-label={T.marco}
          className="editor-foto__marco"
          style={{
            left: `${(recorte.x / girada.ancho) * 100}%`,
            top: `${(recorte.y / girada.alto) * 100}%`,
            width: `${(recorte.ancho / girada.ancho) * 100}%`,
            height: `${(recorte.alto / girada.alto) * 100}%`,
          }}
          onPointerDown={alPresionar}
          onPointerMove={alArrastrar}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onKeyDown={alTeclear}
        >
          {ESQUINAS.map(({ id, lado }) => (
            <span
              key={id}
              aria-hidden="true"
              data-esquina={id}
              className="editor-foto__asa"
              onPointerDown={(e) => alPresionarEsquina(e, lado)}
              onPointerMove={alArrastrar}
              onPointerUp={alSoltar}
              onPointerCancel={alSoltar}
            />
          ))}
        </div>
      </div>
    )
  }

  const hayLote = Array.isArray(lote) && lote.length > 0

  return createPortal(
    <div ref={dialogo} role="dialog" aria-modal="true" aria-label={titulo} className="editor-foto">
      <header className="editor-foto__cabecera">
        <h2>{titulo}</h2>
        <BotonCircular etiqueta={`Cerrar ${titulo.toLowerCase()}`} icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
      </header>

      {hayLote && (
        <aside className="editor-foto__lote" aria-label={T.lote}>
          <ul className="editor-foto__lote-lista">
            {lote.map((item, i) => {
              const estadoItem = i < indiceLote ? 'lista' : i === indiceLote ? 'actual' : 'pendiente'
              return (
                <li
                  key={item.id}
                  className={`editor-foto__lote-item editor-foto__lote-item--${estadoItem}`}
                  aria-current={estadoItem === 'actual' ? 'true' : undefined}
                  aria-label={T.fotoLote(i + 1, item.nombre, T.estadoLote[estadoItem])}
                >
                  <MiniaturaLote archivo={item.archivo} />
                  {estadoItem === 'lista' && <Icono nombre="check" className="editor-foto__lote-check" />}
                </li>
              )
            })}
          </ul>
          {onAgregar && (
            <>
              <Boton variante="secundario" className="editor-foto__agregar" onClick={() => entrada.current?.click()}>
                <Icono nombre="mas" />
                {T.agregarFoto}
              </Boton>
              <input
                ref={entrada}
                type="file"
                hidden
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  onAgregar([...(e.target.files ?? [])])
                  e.target.value = ''
                }}
              />
            </>
          )}
        </aside>
      )}

      <div className="editor-foto__centro">
        {centro}
        <div
          ref={barra}
          role="toolbar"
          aria-label={T.herramientas}
          aria-orientation="horizontal"
          className="editor-foto__barra ui-vidrio"
          onKeyDown={alTeclearBarra}
        >
          {BARRA.map(({ id, etiqueta, icono, tipo }) => {
            const activa = tipo === 'modo' && id === herramienta
            return (
              <button
                key={id}
                type="button"
                className={`editor-foto__herramienta${activa ? ' editor-foto__herramienta--activa' : ''}`}
                aria-label={etiqueta}
                title={etiqueta}
                aria-pressed={tipo === 'modo' ? activa : id === 'espejar' ? estado.espejo : undefined}
                tabIndex={foco === id ? 0 : -1}
                disabled={deshabilitada(id)}
                onFocus={() => setFoco(id)}
                onClick={() => usarHerramienta(id)}
              >
                <Icono nombre={icono} />
              </button>
            )
          })}
        </div>
      </div>

      <aside className="editor-foto__panel">
        {bitmap && (
          <section className="editor-foto__tarjeta editor-foto__tarjeta--vista" aria-label={T.resultado}>
            <LienzoResultado
              bitmap={bitmap}
              estado={estado}
              ancho={RESULTADO.ancho}
              alto={RESULTADO.alto}
              className="editor-foto__resultado"
              role="img"
              aria-label={T.resultado}
            />
          </section>
        )}

        {bitmap && (
          <div className="editor-foto__tarjetas">
            <section className="editor-foto__tarjeta" data-activa={enModoRecorte} aria-labelledby="editor-foto-recorte">
              <h3 id="editor-foto-recorte">{T.recorteTitulo}</h3>
              <p className="editor-foto__ayuda">{T.recorteInfo}</p>
              <Rango
                etiqueta={T.zoom}
                valor={estado.zoom}
                min={1}
                max={ZOOM_MAXIMO}
                paso={0.05}
                onCambio={cambiarZoom}
                formato={(v) => `${v.toFixed(1)}×`}
              />
              <div className="editor-foto__giros">
                <BotonCircular etiqueta={T.girarIzquierda} icono="rotar-izq" tamanio="sm" onClick={() => aplicar((e) => girar(e, -1))} />
                <BotonCircular etiqueta={T.girarDerecha} icono="rotar-der" tamanio="sm" onClick={() => aplicar((e) => girar(e, 1))} />
              </div>
            </section>

            <section className="editor-foto__tarjeta" data-activa={herramienta === 'ajustes'} aria-labelledby="editor-foto-ajustes">
              <h3 id="editor-foto-ajustes">{T.ajustes}</h3>
              {AJUSTES.map(({ clave, etiqueta }) => (
                <Rango
                  key={clave}
                  etiqueta={etiqueta}
                  valor={estado[clave]}
                  min={-AJUSTE_MAXIMO}
                  max={AJUSTE_MAXIMO}
                  paso={1}
                  onCambio={ajustar(clave)}
                  formato={(v) => (v > 0 ? `+${v}` : `${v}`)}
                />
              ))}
            </section>

            <section className="editor-foto__tarjeta" data-activa={herramienta === 'filtros'} aria-labelledby="editor-foto-filtros">
              <h3 id="editor-foto-filtros">{T.filtros}</h3>
              <div className="editor-foto__filtros">
                {FILTROS.map(({ id }) => (
                  <button
                    key={id}
                    type="button"
                    className="editor-foto__filtro"
                    aria-pressed={estado.filtro === id}
                    onClick={() => aplicar((e) => ({ ...e, filtro: id }))}
                  >
                    <LienzoResultado
                      bitmap={bitmap}
                      estado={{ ...estadoInicial(), giro: estado.giro, espejo: estado.espejo, filtro: id }}
                      ancho={MINIATURA.ancho}
                      alto={MINIATURA.alto}
                      aria-hidden="true"
                    />
                    <span>{T.filtro[id]}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {bitmap && (
          <section className="editor-foto__tarjeta">
            <Campo
              etiqueta={T.descripcion}
              value={leyenda}
              maxLength={LEYENDA_MAXIMA}
              onChange={(e) => setLeyenda(e.target.value)}
              disabled={procesando}
            />
          </section>
        )}

        {bitmap && (
          <div className="editor-foto__pie">
            {error && <Alerta variante="error">{error}</Alerta>}
            <div className="editor-foto__acciones">
              <Boton variante="fantasma" onClick={() => aplicar(() => estadoInicial())} disabled={procesando || !hayCambios(estado)}>
                {T.restablecer}
              </Boton>
              {permitirSaltar && (
                <Boton variante="fantasma" onClick={() => confirmar(estadoInicial())} disabled={procesando}>
                  {T.saltar}
                </Boton>
              )}
            </div>
            <Boton variante="primario" className="editor-foto__primario" onClick={() => confirmar(estado)} disabled={procesando}>
              {procesando ? T.procesando : accion}
            </Boton>
          </div>
        )}
      </aside>
    </div>,
    document.body
  )
}

export default EditorFoto
