import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogo } from '../../hooks/useDialogo'
import { useEscritorio } from '../../hooks/useEscritorio'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { colorPromedio, hayAjustesPixel, procesarPixeles } from '../../utils/ajustesFoto'
import {
  ANGULO_MAXIMO,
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
import { ajustarAngulo, ajustarEscala, ajustarPosicion, cajaAlineada } from '../../utils/guiasCapas'
import {
  TAM_MAXIMO,
  TAM_MINIMO,
  actualizarCapa,
  agregarCapa,
  capaEnPunto,
  dibujarCapas,
  dibujarMarco,
  escalarCapa,
  fuenteCss,
  limitesCapa,
  moverCapa,
  nuevaCapa,
  quitarCapa,
  rotarCapa,
} from '../../utils/capasFoto'
import { hayStickersDeImagen, precargarStickers } from '../../utils/stickersFoto'
import { moverIndice } from '../../utils/reordenar'
import { deshacer, historialNuevo, puedeDeshacer, puedeRehacer, registrar, rehacer } from '../../utils/historialEdicion'
import { estadoParaBorrador, restaurarBorrador } from '../../utils/borradorFoto'
import { abrirImagen, exportarFoto, exportarOriginalReducido } from '../../utils/imagenFototeca'
import { FOTOTECA, aspectoDe } from '../../utils/formatosFoto'
import { formatosFotoTextos, fototecaTextos, textoDeError } from '../../utils/textos'
import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import CampoPildora from '../ui/CampoPildora'
import Icono from '../ui/Icono'
import Spinner from '../ui/Spinner'
import { Rango, Tarjeta } from './ControlesEditor'
import { CajaCapa, TarjetaCapas, TarjetaMarco, TarjetaStickers, TarjetaTexto } from './PanelCapas'
import CurvasTono from './CurvasTono'
import '../../css/paginas/editorFoto.css'

const T = fototecaTextos.editor
const LADO_VISTA = 900
const PASO = 0.01
const PASO_GRANDE = 0.05
const PASO_ZOOM = 0.1
const LEYENDA_MAXIMA = 140
const MINIATURA = { ancho: 56, alto: 70 }
const RESULTADO = { ancho: 192, alto: 240 }

/**
 * Herramientas de la barra. `modo` cambia la(s) tarjeta(s) activa(s); `accion` aplica al instante; `mantener` actúa
 * mientras está presionada (comparar). En escritorio los paneles laterales ya muestran todos los ajustes, así que la
 * barra queda para lo creativo; en móvil mezcla ajustes y herramientas creativas.
 */
const H = {
  mover: { id: 'mover', etiqueta: T.mover, icono: 'mover', tipo: 'modo' },
  girar: { id: 'girar', etiqueta: T.girar, icono: 'rotar-der', tipo: 'accion' },
  espejar: { id: 'espejar', etiqueta: T.espejar, icono: 'espejo', tipo: 'accion' },
  ajustes: { id: 'ajustes', etiqueta: T.ajustes, icono: 'ajustes', tipo: 'modo' },
  curvas: { id: 'curvas', etiqueta: T.curvas, icono: 'curvas', tipo: 'modo' },
  filtros: { id: 'filtros', etiqueta: T.filtros, icono: 'varita', tipo: 'modo' },
  texto: { id: 'texto', etiqueta: T.texto, icono: 'texto', tipo: 'modo' },
  stickers: { id: 'stickers', etiqueta: T.stickersTitulo, icono: 'emoji', tipo: 'modo' },
  marco: { id: 'marco', etiqueta: T.decoMarco, icono: 'marco', tipo: 'modo' },
  comparar: { id: 'comparar', etiqueta: T.comparar, icono: 'ojo', tipo: 'mantener' },
  deshacer: { id: 'deshacer', etiqueta: T.deshacer, icono: 'deshacer', tipo: 'accion' },
  rehacer: { id: 'rehacer', etiqueta: T.rehacer, icono: 'rehacer', tipo: 'accion' },
}
const BARRA_MOVIL = [H.mover, H.girar, H.espejar, H.ajustes, H.curvas, H.filtros, H.texto, H.stickers, H.marco, H.comparar, H.deshacer, H.rehacer]
const BARRA_ESCRITORIO = [H.mover, H.texto, H.stickers, H.marco, H.comparar, H.deshacer, H.rehacer]
/** Herramientas de capas (texto, stickers y marco decorativo): solo en formatos con `capas`. */
const SOLO_CAPAS = new Set(['texto', 'stickers', 'marco'])
/** Qué tarjetas muestra (en móvil) cada herramienta de modo. */
const GRUPO_DE = { mover: 'recorte', ajustes: 'ajustes', curvas: 'curvas', filtros: 'filtros', texto: 'texto', stickers: 'stickers', marco: 'marco' }
/** Resolución de la vista previa de las capas y el marco (mitad de la exportación); las capas son relativas al marco. */
const SALIDA_VISTA = { ancho: 540, alto: 675 }

const signo = (v) => (v > 0 ? `+${v}` : `${v}`)
const SECCIONES = {
  recorte: {
    grupo: 'recorte',
    nombre: T.secciones.recorte,
    neutro: { zoom: 1, cx: 0.5, cy: 0.5, angulo: 0 },
    controles: [
      { clave: 'zoom', etiqueta: T.zoom, min: 1, max: ZOOM_MAXIMO, paso: 0.05, neutro: 1, formato: (v) => `${v.toFixed(1)}×` },
      { clave: 'angulo', etiqueta: T.enderezar, min: -ANGULO_MAXIMO, max: ANGULO_MAXIMO, paso: 0.5, neutro: 0, formato: (v) => `${v > 0 ? '+' : ''}${v}°` },
    ],
  },
  luz: {
    grupo: 'ajustes',
    nombre: T.secciones.luz,
    neutro: { brillo: 0, contraste: 0, luces: 0, sombras: 0 },
    controles: [
      { clave: 'brillo', etiqueta: T.brillo, min: -50, max: 50, paso: 1, neutro: 0, formato: signo },
      { clave: 'contraste', etiqueta: T.contraste, min: -50, max: 50, paso: 1, neutro: 0, formato: signo },
      { clave: 'luces', etiqueta: T.luces, min: -100, max: 100, paso: 1, neutro: 0, formato: signo },
      { clave: 'sombras', etiqueta: T.sombras, min: -100, max: 100, paso: 1, neutro: 0, formato: signo },
    ],
  },
  color: {
    grupo: 'ajustes',
    nombre: T.secciones.color,
    neutro: { temperatura: 0, tinte: 0, saturacion: 0, vibrancia: 0 },
    controles: [
      { clave: 'temperatura', etiqueta: T.temperatura, min: -100, max: 100, paso: 1, neutro: 0, formato: signo },
      { clave: 'tinte', etiqueta: T.tinte, min: -100, max: 100, paso: 1, neutro: 0, formato: signo },
      { clave: 'saturacion', etiqueta: T.saturacion, min: -50, max: 50, paso: 1, neutro: 0, formato: signo },
      { clave: 'vibrancia', etiqueta: T.vibrancia, min: -100, max: 100, paso: 1, neutro: 0, formato: signo },
    ],
  },
  detalle: {
    grupo: 'ajustes',
    nombre: T.secciones.detalle,
    neutro: { nitidez: 0, vineta: 0, grano: 0 },
    controles: [
      { clave: 'nitidez', etiqueta: T.nitidez, min: 0, max: 100, paso: 1, neutro: 0, formato: (v) => `${v}` },
      { clave: 'vineta', etiqueta: T.vineta, min: 0, max: 100, paso: 1, neutro: 0, formato: (v) => `${v}` },
      { clave: 'grano', etiqueta: T.grano, min: 0, max: 100, paso: 1, neutro: 0, formato: (v) => `${v}` },
    ],
  },
}
const CURVAS = { grupo: 'curvas', nombre: T.secciones.curvas, neutro: { curvaSombras: 0, curvaMedios: 0, curvaLuces: 0 } }
const CLAVE_CURVA = { sombras: 'curvaSombras', medios: 'curvaMedios', luces: 'curvaLuces' }
const ESQUINAS = [
  { id: 'nw', lado: -1 },
  { id: 'ne', lado: 1 },
  { id: 'sw', lado: -1 },
  { id: 'se', lado: 1 },
]

/** Dibuja el resultado (recorte 4:5 con giro, espejo, enderezado, filtro y ajustes) en un lienzo de `ancho`×`alto`. */
function LienzoResultado({ bitmap, estado, ancho, alto, conPixeles = false, className = '', ...resto }) {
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
    if (conPixeles && hayAjustesPixel(estado)) {
      contexto.setTransform(1, 0, 0, 1, 0, 0)
      contexto.filter = 'none'
      contexto.putImageData(procesarPixeles(contexto.getImageData(0, 0, ancho, alto), estado), 0, 0)
    }
  }, [bitmap, estado, ancho, alto, filtro, conPixeles])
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
 * escenario oscuro con el marco 4:5 al centro (barra flotante de vidrio abajo) y tarjetas de vidrio a la derecha con el
 * botón primario al pie; detrás, un resplandor del color de la foto. Móvil: lote en una tira, escenario arriba, barra en
 * una fila, tarjetas de la herramienta activa y botón primario fijo abajo. Sin dependencias: `canvas` 2D (filtro CSS para
 * exposición, contraste, saturación y presets) y `ImageData` para el resto (`utils/ajustesFoto`); la vista previa va a
 * escala reducida y la exportación a 1080×1350. Recorte bloqueado en 4:5 (arrastrar, flechas, esquinas, + y -), enderezar
 * ±15°, giro de 90°, espejo, curvas, filtros, comparar con el original (mantener presionado) y deshacer/rehacer.
 *
 * `fuente`: `File`/`Blob` o URL de una foto ya subida (se baja con la sesión). `lote`/`indiceLote` (opcionales) muestran
 * las fotos de la tanda; `onAgregar(files)` agrega más. `onConfirmar({ archivo, leyenda })` recibe el resultado;
 * `permitirSaltar` suma "Saltar edición" (recorte centrado sin ajustes). `formato` (utils/formatosFoto, defecto la Fototeca
 * 4:5 a 1080×1350) fija la proporción del marco y la salida y qué herramientas se ofrecen: el logo de un lugar es 1:1 con
 * máscara circular y las fotos de evento y de lugar no llevan leyenda, texto, stickers, marco ni borradores.
 */
function EditorFoto({
  fuente,
  nombre = 'foto',
  leyendaInicial = '',
  titulo = T.titulo,
  accion = T.subir,
  permitirSaltar = false,
  borrador = null,
  onGuardarBorrador,
  formato = FOTOTECA,
  textos = null,
  lote = null,
  indiceLote = 0,
  onAgregar,
  onConfirmar,
  onCerrar,
}) {
  const dialogo = useDialogo(true, onCerrar, { focoInicial: 'contenedor' })
  const [bitmap, setBitmap] = useState(null)
  const [errorAbrir, setErrorAbrir] = useState(false)
  // Un borrador reabierto arranca con su estado exacto (validado y acotado por `restaurarBorrador`).
  const [restaurado] = useState(() => (borrador ? restaurarBorrador(borrador.estado) : null))
  const [historial, setHistorial] = useState(() => historialNuevo(restaurado?.estado ?? estadoInicial()))
  const [herramienta, setHerramienta] = useState('mover')
  const [comparando, setComparando] = useState(false)
  const [ambiente, setAmbiente] = useState(null)
  const [leyenda, setLeyenda] = useState(restaurado ? restaurado.leyenda : (leyendaInicial ?? ''))
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [foco, setFoco] = useState('mover')
  const [capaSel, setCapaSel] = useState(null)
  const [guias, setGuias] = useState([])
  const [anguloVista, setAnguloVista] = useState(null)
  const ultimoIman = useRef([])
  const reducido = usePrefiereMenosMovimiento()
  const escritorio = useEscritorio()
  const contadorCapas = useRef(Math.max(0, ...(restaurado?.estado.capas ?? []).map((c) => Number(/(\d+)$/.exec(c.id)?.[1] ?? 0))))
  const capasLienzo = useRef(null)
  const marcoRef = useRef(null)
  const lienzo = useRef(null)
  const escenario = useRef(null)
  const barra = useRef(null)
  const entrada = useRef(null)
  const arrastre = useRef(null)
  const estado = historial.presente
  const aspecto = aspectoDe(formato)
  // Los textos que dicen la proporción cambian con el formato; `textos` los pisa a mano.
  const tx = { recorteNombre: T.secciones.recorte, recorteInfo: T.recorteInfo, marco: T.marco, ...formatosFotoTextos[formato.id], ...textos }
  const salida = formato.salida
  const miniatura = { ancho: MINIATURA.ancho, alto: Math.round(MINIATURA.ancho / aspecto) }
  const resultadoTam = { ancho: RESULTADO.ancho, alto: Math.round(RESULTADO.ancho / aspecto) }
  const capasRef = useRef(estado.capas)
  capasRef.current = estado.capas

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

  // Resplandor ambiente: el color promedio de la foto (miniatura de 16×16), una sola vez al abrirla.
  useEffect(() => {
    if (!bitmap) return
    const mini = document.createElement('canvas')
    mini.width = 16
    mini.height = 16
    const contexto = mini.getContext?.('2d')
    if (!contexto) return
    contexto.drawImage(bitmap, 0, 0, 16, 16)
    const { r, g, b } = colorPromedio(contexto.getImageData(0, 0, 16, 16))
    setAmbiente(`rgb(${r} ${g} ${b})`)
  }, [bitmap])

  const ancho = bitmap?.width ?? 0
  const alto = bitmap?.height ?? 0
  const girada = bitmap ? dimensionesGiradas(ancho, alto, estado.giro) : { ancho: 1, alto: 1 }
  // "Comparar": el original con la misma geometría (giro, espejo, enderezado y recorte), sin filtro ni ajustes.
  const vista = useMemo(
    () =>
      comparando
        ? { ...estadoInicial(), giro: estado.giro, espejo: estado.espejo, angulo: estado.angulo, zoom: estado.zoom, cx: estado.cx, cy: estado.cy }
        : estado,
    [comparando, estado]
  )

  // Vista previa en vivo: la imagen girada/espejada/enderezada completa a escala reducida; el marco se superpone con CSS.
  useEffect(() => {
    const canvas = lienzo.current
    if (!bitmap || !canvas) return undefined
    const pedir = window.requestAnimationFrame ?? ((f) => setTimeout(f, 0))
    const cancelar = window.cancelAnimationFrame ?? clearTimeout
    const id = pedir(() => {
      const escala = Math.min(1, LADO_VISTA / Math.max(girada.ancho, girada.alto))
      canvas.width = Math.max(1, Math.round(girada.ancho * escala))
      canvas.height = Math.max(1, Math.round(girada.alto * escala))
      const contexto = canvas.getContext('2d')
      if (!contexto) return
      contexto.imageSmoothingQuality = 'high'
      contexto.filter = filtroCss(vista)
      contexto.setTransform(...matrizVista(ancho, alto, vista, escala))
      contexto.drawImage(bitmap, 0, 0)
      if (hayAjustesPixel(vista)) {
        contexto.setTransform(1, 0, 0, 1, 0, 0)
        contexto.filter = 'none'
        const r = rectRecorte(ancho, alto, vista, aspecto)
        const region = { x: r.x * escala, y: r.y * escala, ancho: r.ancho * escala, alto: r.alto * escala }
        contexto.putImageData(procesarPixeles(contexto.getImageData(0, 0, canvas.width, canvas.height), vista, { region }), 0, 0)
      }
    })
    return () => cancelar(id)
  }, [bitmap, ancho, alto, girada.ancho, girada.alto, vista, aspecto])

  // Los stickers de imagen se descargan aparte (una vez, con caché) y recién ahí se redibujan.
  const [imagenesSticker, setImagenesSticker] = useState(() => new Map())
  useEffect(() => {
    let vigente = true
    if (!hayStickersDeImagen(vista.capas)) {
      setImagenesSticker((previo) => (previo.size === 0 ? previo : new Map()))
      return undefined
    }
    precargarStickers(vista.capas).then((mapa) => vigente && setImagenesSticker(mapa))
    return () => {
      vigente = false
    }
  }, [vista.capas])

  // Capas de texto/sticker y marco: sobre un lienzo propio a la mitad de la exportación (mismas fracciones del marco).
  useEffect(() => {
    const canvas = capasLienzo.current
    if (!canvas) return
    const contexto = canvas.getContext('2d')
    if (!contexto) return
    contexto.clearRect(0, 0, SALIDA_VISTA.ancho, SALIDA_VISTA.alto)
    dibujarMarco(contexto, vista.marco, SALIDA_VISTA)
    dibujarCapas(contexto, vista.capas, SALIDA_VISTA, imagenesSticker)
  }, [bitmap, vista.capas, vista.marco, imagenesSticker])

  const recorte = bitmap ? rectRecorte(ancho, alto, estado, aspecto) : null

  /** Aplica un cambio al estado y lo anota en el historial (los cambios seguidos de una `clave` se agrupan). */
  const aplicar = (cambio, clave = null) =>
    setHistorial((h) => registrar(h, cambio(h.presente), { clave, ahora: Date.now() }))
  const moverFraccion = (dx, dy) => aplicar((e) => mover(ancho, alto, e, dx, dy, aspecto), 'marco')
  /** Cambia un valor del estado; el recorte vuelve a acotarse (zoom y enderezado cambian el tamaño máximo del marco). */
  const poner = (clave, valor) =>
    aplicar((e) => {
      const siguiente = { ...e, [clave]: valor }
      return clave === 'zoom' || clave === 'angulo' ? normalizarRecorte(ancho, alto, siguiente, aspecto) : siguiente
    }, clave)
  const restablecer = (neutro) => aplicar((e) => normalizarRecorte(ancho, alto, { ...e, ...neutro }, aspecto))
  const cambiarZoom = (zoom) => poner('zoom', Math.min(ZOOM_MAXIMO, Math.max(1, zoom)))

  // ---- capas de texto y emoji ----
  const capas = estado.capas
  const capaActual = capas.find((c) => c.id === capaSel) ?? null
  const modoCapas = herramienta === 'texto' || herramienta === 'stickers'
  const medirCtx = useMemo(() => (typeof document === 'undefined' ? null : (document.createElement('canvas').getContext?.('2d') ?? null)), [])
  const medir = (texto, tamPx, capa) => {
    if (!medirCtx) return { ancho: texto.length * tamPx * 0.55 }
    medirCtx.font = fuenteCss(capa, tamPx)
    return { ancho: medirCtx.measureText(texto).width }
  }
  const cambiarCapas = (fn, clave = null) => aplicar((e) => ({ ...e, capas: fn(e.capas) }), clave)
  const nuevoIdCapa = () => `capa-${(contadorCapas.current += 1)}`
  const agregarTexto = (x = 0.5, y = 0.5) => {
    const id = nuevoIdCapa()
    cambiarCapas((c) => agregarCapa(c, nuevaCapa(id, { x, y })))
    setCapaSel(id)
  }
  const agregarSticker = (paquete, stickerId) => {
    const id = nuevoIdCapa()
    cambiarCapas((c) => agregarCapa(c, nuevaCapa(id, { tipo: 'sticker', paquete, stickerId })))
    setCapaSel(id)
  }
  const cambiarCapa = (id, cambios, clave) => cambiarCapas((c) => actualizarCapa(c, id, cambios), clave)
  const eliminarCapa = (id) => {
    cambiarCapas((c) => quitarCapa(c, id))
    if (capaSel === id) setCapaSel(null)
  }
  const cajaMarco = () => marcoRef.current?.getBoundingClientRect()
  /** Una vibración corta cuando la capa entra en un imán nuevo (si el dispositivo la tiene y no se pidió menos movimiento). */
  const vibrarAlPegarse = (claves) => {
    const previas = ultimoIman.current
    if (claves.some((c) => !previas.includes(c)) && !reducido && typeof navigator !== 'undefined') navigator.vibrate?.(10)
    ultimoIman.current = claves
  }

  const alPresionarCapas = (e) => {
    const caja = e.currentTarget.getBoundingClientRect()
    if (!caja.width) return
    const fx = (e.clientX - caja.left) / caja.width
    const fy = (e.clientY - caja.top) / caja.height
    const tocada = capaEnPunto(capasRef.current, fx, fy, SALIDA_VISTA, medir, imagenesSticker)
    if (tocada) {
      setCapaSel(tocada.id)
      arrastre.current = { tipo: 'capa', id: e.pointerId, x: e.clientX, y: e.clientY, capaId: tocada.id, crudo: { x: tocada.x, y: tocada.y } }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } else if (herramienta === 'texto') agregarTexto(fx, fy)
    else setCapaSel(null)
  }
  const alPresionarCaja = (e) => {
    e.stopPropagation()
    arrastre.current = { tipo: 'capa', id: e.pointerId, x: e.clientX, y: e.clientY, capaId: capaActual.id, crudo: { x: capaActual.x, y: capaActual.y } }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const alPresionarAsa = (e) => {
    e.stopPropagation()
    const caja = cajaMarco()
    const cx = (caja?.left ?? 0) + capaActual.x * (caja?.width ?? 0)
    const cy = (caja?.top ?? 0) + capaActual.y * (caja?.height ?? 0)
    const d0 = Math.hypot(e.clientX - cx, e.clientY - cy) || 1
    arrastre.current = { tipo: 'asa', id: e.pointerId, capaId: capaActual.id, cx, cy, d0, a0: Math.atan2(e.clientY - cy, e.clientX - cx), tam0: capaActual.tam, rot0: capaActual.rotacion }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const alArrastrarCapa = (e) => {
    const a = arrastre.current
    const caja = cajaMarco()
    if (!a || a.id !== e.pointerId || !caja?.width) return
    e.stopPropagation()
    if (a.tipo === 'asa') {
      const d = Math.hypot(e.clientX - a.cx, e.clientY - a.cy)
      const angulo = Math.atan2(e.clientY - a.cy, e.clientX - a.cx)
      const capa = capasRef.current.find((c) => c.id === a.capaId)
      const crudoTam = Math.min(TAM_MAXIMO, Math.max(TAM_MINIMO, (a.tam0 * d) / a.d0))
      const giro = ajustarAngulo(a.rot0 + ((angulo - a.a0) * 180) / Math.PI, { desactivado: e.altKey })
      const escala = ajustarEscala(crudoTam, capa?.tipo === 'sticker' ? 0.2 : 0.08, { desactivado: e.altKey })
      cambiarCapa(a.capaId, { tam: escala.tam, rotacion: giro.angulo }, 'capa-asa')
      setAnguloVista(Math.round(giro.angulo))
      vibrarAlPegarse(giro.ajustado ? [`angulo${giro.angulo}`] : escala.ajustado ? ['escala'] : [])
      return
    }
    // El movimiento se acumula sin el ajuste (así se puede salir del imán) y se pega recién al aplicarlo.
    const crudo = {
      x: Math.min(1, Math.max(0, a.crudo.x + (e.clientX - a.x) / caja.width)),
      y: Math.min(1, Math.max(0, a.crudo.y + (e.clientY - a.y) / caja.height)),
    }
    const alineada = (c) => {
      const l = limitesCapa(c, SALIDA_VISTA, (texto, tam) => medir(texto, tam, c), imagenesSticker)
      return cajaAlineada(l.ancho / SALIDA_VISTA.ancho, l.alto / SALIDA_VISTA.alto, c.rotacion)
    }
    const propia = capasRef.current.find((c) => c.id === a.capaId)
    const otras = capasRef.current.filter((c) => c.id !== a.capaId).map((c) => ({ x: c.x, y: c.y, ...alineada(c) }))
    const iman = ajustarPosicion({ ...crudo, ...(propia ? alineada(propia) : { ancho: 0, alto: 0 }) }, { marco: { ancho: caja.width, alto: caja.height }, otras, desactivado: e.altKey })
    cambiarCapas((c) => c.map((x) => (x.id === a.capaId ? { ...x, x: Math.min(1, Math.max(0, iman.x)), y: Math.min(1, Math.max(0, iman.y)) } : x)), 'capa-mover')
    setGuias(iman.guias)
    vibrarAlPegarse(iman.guias.map((g) => `${g.eje}${g.pos}`))
    arrastre.current = { ...a, x: e.clientX, y: e.clientY, crudo }
  }
  const alSoltarCapa = (e) => {
    if (arrastre.current?.id === e.pointerId) {
      e.stopPropagation()
      arrastre.current = null
      setGuias([])
      setAnguloVista(null)
      ultimoIman.current = []
    }
  }
  const alTeclearCaja = (e) => {
    const paso = e.shiftKey ? PASO_GRANDE : PASO
    const id = capaActual.id
    const mueve = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key]
    if (mueve) cambiarCapas((c) => moverCapa(c, id, ...mueve), 'capa-mover')
    else if (e.key === '+' || e.key === '=') cambiarCapas((c) => escalarCapa(c, id, 1.1), 'capa-tam')
    else if (e.key === '-' || e.key === '_') cambiarCapas((c) => escalarCapa(c, id, 1 / 1.1), 'capa-tam')
    else if (e.key === ']') cambiarCapas((c) => rotarCapa(c, id, 5), 'capa-rot')
    else if (e.key === '[') cambiarCapas((c) => rotarCapa(c, id, -5), 'capa-rot')
    else if (e.key === 'Delete' || e.key === 'Backspace') eliminarCapa(id)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  const alPresionar = (e) => {
    if (modoCapas) {
      alPresionarCapas(e)
      return
    }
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
    if (id === 'girar') aplicar((e) => normalizarRecorte(ancho, alto, girar(e, 1), aspecto))
    else if (id === 'espejar') aplicar(espejar)
    else if (id === 'deshacer') setHistorial(deshacer)
    else if (id === 'rehacer') setHistorial(rehacer)
    else if (id !== 'comparar') setHerramienta(id)
  }
  const herramientasDelFormato = (lista) => (formato.capas ? lista : lista.filter((h) => !SOLO_CAPAS.has(h.id)))
  const barraHerramientas = herramientasDelFormato(escritorio ? BARRA_ESCRITORIO : BARRA_MOVIL)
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

  const confirmar = async (estadoUsado) => {
    setProcesando(true)
    setError('')
    let archivo
    try {
      // La Fototeca exporta con la salida por defecto de exportarFoto (1080×1350); los demás formatos la piden explícita.
      archivo = await exportarFoto(bitmap, estadoUsado, nombre, ...(formato.salida === FOTOTECA.salida ? [] : [salida]))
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

  const grupoActivo = GRUPO_DE[herramienta]

  /** Guarda el trabajo como borrador: original reducido (salvo que ya esté en el servidor), miniatura y todo el estado. */
  const guardarBorrador = async () => {
    setProcesando(true)
    setError('')
    let datos
    try {
      const reabierto = Boolean(borrador) && typeof fuente === 'string'
      const miniatura = await exportarFoto(bitmap, estado, 'miniatura', { ancho: 240, alto: 300 })
      const imagen = reabierto ? undefined : await exportarOriginalReducido(bitmap, nombre)
      datos = { ...(imagen ? { imagen } : {}), miniatura, estado: estadoParaBorrador(estado, leyenda) }
    } catch {
      setError(T.errorExportar)
      setProcesando(false)
      return
    }
    try {
      await onGuardarBorrador(datos)
    } catch (e) {
      setError(textoDeError(e, T.errorBorrador))
    } finally {
      setProcesando(false)
    }
  }
  const editado = (neutro) => Object.keys(neutro).some((clave) => estado[clave] !== neutro[clave])
  const rangos = (seccion) =>
    seccion.controles.map((c) => (
      <Rango key={c.clave} etiqueta={c.etiqueta} valor={estado[c.clave]} min={c.min} max={c.max} paso={c.paso} neutro={c.neutro} formato={c.formato} onCambio={(v) => poner(c.clave, v)} />
    ))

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
          ref={marcoRef}
          role="group"
          tabIndex={0}
          aria-label={tx.marco}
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
          {guias.length > 0 && (
            <div className="editor-foto__guias" aria-hidden="true">
              {guias.map((g) => (
                <span key={`${g.eje}${g.pos}`} className={`editor-foto__guia editor-foto__guia--${g.eje}`} data-tipo={g.tipo} style={{ [g.eje === 'x' ? 'left' : 'top']: `${g.pos * 100}%` }} />
              ))}
            </div>
          )}
          {anguloVista !== null && (
            <span className="editor-foto__angulo" aria-hidden="true">
              {`${anguloVista}°`}
            </span>
          )}
          <canvas ref={capasLienzo} className="editor-foto__capas" aria-hidden="true" width={SALIDA_VISTA.ancho} height={SALIDA_VISTA.alto} />
          {capaActual && modoCapas && !comparando && (
            <CajaCapa capa={capaActual} medir={medir} imagenes={imagenesSticker} onPresionar={alPresionarCaja} onMover={alArrastrarCapa} onSoltar={alSoltarCapa} onTeclear={alTeclearCaja} onAsa={{ presionar: alPresionarAsa, mover: alArrastrarCapa, soltar: alSoltarCapa }} />
          )}
          <span className="editor-foto__medida">{`${salida.ancho} × ${salida.alto} px`}</span>
        </div>
      </div>
    )
  }

  const hayLote = Array.isArray(lote) && lote.length > 0

  return createPortal(
    <div
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      className={`editor-foto${formato.circular ? ' editor-foto--circular' : ''}`}
      style={{ ...(ambiente ? { '--ambiente': ambiente } : null), '--editor-aspecto': `${salida.ancho} / ${salida.alto}` }}
    >
      <header className="editor-foto__cabecera">
        <h2>{titulo}</h2>
        <BotonCircular etiqueta={`Cerrar ${titulo.toLowerCase()}`} icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
      </header>

      <div className="editor-foto__izq">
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

        {bitmap && (
          <div className="editor-foto__tarjetas">
            <Tarjeta id="editor-foto-filtros" grupo="filtros" activa={grupoActivo === 'filtros'} nombre={T.secciones.filtros} fija={escritorio} editada={estado.filtro !== 'original'} onRestablecer={() => restablecer({ filtro: 'original' })}>
              <div className="editor-foto__filtros">
                {FILTROS.map(({ id }) => (
                  <button
                    key={id}
                    type="button"
                    className="editor-foto__filtro"
                    aria-label={T.filtro[id]}
                    title={T.filtro[id]}
                    data-nombre={T.filtro[id]}
                    aria-pressed={estado.filtro === id}
                    onClick={() => aplicar((e) => ({ ...e, filtro: id }))}
                  >
                    <LienzoResultado
                      bitmap={bitmap}
                      estado={{ ...estadoInicial(), giro: estado.giro, espejo: estado.espejo, filtro: id }}
                      ancho={miniatura.ancho}
                      alto={miniatura.alto}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </Tarjeta>

            <Tarjeta id="editor-foto-recorte" grupo="recorte" activa={grupoActivo === 'recorte'} nombre={tx.recorteNombre} editada={editado(SECCIONES.recorte.neutro) || estado.giro !== 0 || estado.espejo} onRestablecer={() => restablecer(SECCIONES.recorte.neutro)}>
              <p className="editor-foto__ayuda">{tx.recorteInfo}</p>
              {rangos(SECCIONES.recorte)}
              <div className="editor-foto__giros">
                <BotonCircular etiqueta={T.girarIzquierda} icono="rotar-izq" tamanio="sm" onClick={() => aplicar((e) => normalizarRecorte(ancho, alto, girar(e, -1), aspecto))} />
                <BotonCircular etiqueta={T.girarDerecha} icono="rotar-der" tamanio="sm" onClick={() => aplicar((e) => normalizarRecorte(ancho, alto, girar(e, 1), aspecto))} />
              </div>
            </Tarjeta>
          </div>
        )}
      </div>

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
          {barraHerramientas.map(({ id, etiqueta, icono, tipo }) => {
            const activa = tipo === 'modo' && id === herramienta
            const mantener = tipo === 'mantener' ? {
              onPointerDown: () => setComparando(true),
              onPointerUp: () => setComparando(false),
              onPointerLeave: () => setComparando(false),
              onPointerCancel: () => setComparando(false),
              onBlur: () => setComparando(false),
              onKeyDown: (e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault()
                  setComparando(true)
                }
              },
              onKeyUp: (e) => {
                if (e.key === ' ' || e.key === 'Enter') setComparando(false)
              },
            } : {}
            return (
              <button
                key={id}
                type="button"
                className={`editor-foto__herramienta${activa ? ' editor-foto__herramienta--activa' : ''}`}
                aria-label={etiqueta}
                title={tipo === 'mantener' ? T.compararAyuda : etiqueta}
                aria-pressed={tipo === 'modo' ? activa : tipo === 'mantener' ? comparando : id === 'espejar' ? estado.espejo : undefined}
                {...mantener}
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
              ancho={resultadoTam.ancho}
              alto={resultadoTam.alto}
              conPixeles
              className="editor-foto__resultado"
              role="img"
              aria-label={T.resultado}
            />
          </section>
        )}

        {bitmap && (
          <div className="editor-foto__tarjetas">
            {formato.capas && (
              <>
                <TarjetaCapas activa={modoCapas} capas={capas} seleccionada={capaSel} onSeleccionar={setCapaSel} onReordenar={(desde, hasta) => cambiarCapas((c) => moverIndice(c, desde, hasta))} />
                <TarjetaTexto activa={grupoActivo === 'texto'} capas={capas} seleccionada={capaSel} onAgregar={() => agregarTexto()} onCambiar={cambiarCapa} onEliminar={eliminarCapa} />
                <TarjetaStickers activa={grupoActivo === 'stickers'} capas={capas} seleccionada={capaSel} onAgregar={agregarSticker} onCambiar={cambiarCapa} onEliminar={eliminarCapa} />
                <TarjetaMarco activa={grupoActivo === 'marco'} marco={estado.marco} onElegir={(m) => aplicar((e) => ({ ...e, marco: m }))} />
              </>
            )}

            {['luz', 'color', 'detalle'].map((clave) => (
              <Tarjeta
                key={clave}
                id={`editor-foto-${clave}`}
                grupo="ajustes"
                activa={grupoActivo === 'ajustes'}
                nombre={SECCIONES[clave].nombre}
                editada={editado(SECCIONES[clave].neutro)}
                onRestablecer={() => restablecer(SECCIONES[clave].neutro)}
              >
                {rangos(SECCIONES[clave])}
              </Tarjeta>
            ))}

            <Tarjeta id="editor-foto-curvas" grupo="curvas" activa={grupoActivo === 'curvas'} nombre={CURVAS.nombre} editada={editado(CURVAS.neutro)} onRestablecer={() => restablecer(CURVAS.neutro)}>
              <p className="editor-foto__ayuda">{T.curvasAyuda}</p>
              <CurvasTono
                valores={{ sombras: estado.curvaSombras, medios: estado.curvaMedios, luces: estado.curvaLuces }}
                onCambio={(clave, valor) => poner(CLAVE_CURVA[clave], valor)}
              />
            </Tarjeta>

          </div>
        )}

        {bitmap && formato.leyenda && (
          <section className="editor-foto__tarjeta" data-grupo="descripcion">
            <CampoPildora etiqueta={T.descripcion} placeholder={T.placeholderDescripcion} value={leyenda} maxLength={LEYENDA_MAXIMA} contadorDesde={120} onChange={(e) => setLeyenda(e.target.value)} disabled={procesando} />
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
            {onGuardarBorrador && formato.borradores && (
              <Boton variante="secundario" className="editor-foto__guardar-borrador" onClick={guardarBorrador} disabled={procesando}>
                {procesando ? T.guardandoBorrador : T.guardarBorrador}
              </Boton>
            )}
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
