import { useCallback, useEffect, useRef, useState } from 'react'
import { anuncioCancelado, anuncioMovimiento, anuncioSoltado, anuncioTomado, desplazamientoFila, indiceDestino, velocidadAutoScroll } from '../utils/reordenar'

const UMBRAL_ARRASTRE = 4

/** Primer ancestro que hace scroll vertical (o el documento). */
function contenedorScroll(el) {
  for (let nodo = el?.parentElement; nodo && nodo !== document.body; nodo = nodo.parentElement) {
    const { overflowY } = getComputedStyle(nodo)
    if ((overflowY === 'auto' || overflowY === 'scroll') && nodo.scrollHeight > nodo.clientHeight) return nodo
  }
  return document.scrollingElement ?? document.documentElement
}

/**
 * Reordenar una lista arrastrando un asa (Pointer Events, sin dependencias) o con el teclado. El que usa el hook pone
 * `ref={refFila(i)}` y `{...estadoFila(i)}` en cada fila y `{...propsAsa(i)}` en su asa (un `<button>`), y recibe
 * `alMover(desde, hasta)` al soltar. Mouse: arrastrar el asa; táctil/lápiz: el asa (`touch-action: none`) arranca el
 * arrastre de inmediato. Cerca de los bordes de la zona con scroll se desplaza sola. Teclado: Espacio o Enter toma, ↑/↓
 * mueven, Espacio o Enter suelta, Escape cancela; todo se anuncia en `anuncio` (para una región `aria-live`).
 * Mientras se arrastra, la fila tomada sigue al puntero (`data-arrastre="tomada"`), las de en medio dejan lugar
 * (`"desplazada"`, con transición salvo movimiento reducido por CSS) y la fila de destino lleva `data-destino`.
 */
export function useReordenable({ cantidad, alMover }) {
  const filas = useRef([])
  const sesion = useRef(null)
  const raf = useRef(0)
  const [estado, setEstado] = useState(null) // { desde, hasta, dy, alto, origen }
  const [anuncio, setAnuncio] = useState('')
  const alMoverRef = useRef(alMover)
  alMoverRef.current = alMover

  const refFila = useCallback((i) => (el) => { filas.current[i] = el }, [])

  const medir = (desde) => {
    const centros = filas.current.slice(0, cantidad).map((el) => {
      const r = el.getBoundingClientRect()
      return r.top + r.height / 2
    })
    const vecina = Math.min(desde + 1, centros.length - 1)
    const alto = centros.length > 1 ? Math.abs(centros[vecina] - centros[vecina - 1]) : (filas.current[desde]?.getBoundingClientRect().height ?? 0)
    return { centros, alto }
  }

  const detenerScroll = () => {
    cancelAnimationFrame(raf.current)
    raf.current = 0
  }
  useEffect(() => detenerScroll, [])

  const terminar = () => {
    detenerScroll()
    sesion.current = null
    setEstado(null)
  }

  const publicar = (s) => {
    s.hasta = indiceDestino(s.centros, s.centros[s.desde] + (s.ultimoY - s.y0))
    setEstado({ desde: s.desde, hasta: s.hasta, dy: s.ultimoY - s.y0 + s.scroll, alto: s.alto, origen: 'puntero' })
  }

  const autoscroll = () => {
    const s = sesion.current
    if (!s?.iniciado) return
    const cont = contenedorScroll(filas.current[s.desde])
    const caja = cont === document.scrollingElement || cont === document.documentElement ? { top: 0, bottom: window.innerHeight } : cont.getBoundingClientRect()
    const v = velocidadAutoScroll(s.ultimoY, caja)
    if (v) {
      const antes = cont.scrollTop
      cont.scrollTop += v
      const real = cont.scrollTop - antes
      if (real) {
        s.centros = s.centros.map((c) => c - real)
        s.scroll += real
        publicar(s)
      }
    }
    raf.current = requestAnimationFrame(autoscroll)
  }

  // ---- puntero ----
  const alPresionar = (i) => (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const { centros, alto } = medir(i)
    sesion.current = { id: e.pointerId, desde: i, hasta: i, y0: e.clientY, ultimoY: e.clientY, centros, alto, scroll: 0, iniciado: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const alMoverPuntero = (e) => {
    const s = sesion.current
    if (!s || e.pointerId !== s.id) return
    s.ultimoY = e.clientY
    if (!s.iniciado) {
      if (Math.abs(e.clientY - s.y0) < UMBRAL_ARRASTRE) return
      s.iniciado = true
      raf.current = requestAnimationFrame(autoscroll)
    }
    publicar(s)
  }
  const alSoltarPuntero = (e) => {
    const s = sesion.current
    if (!s || e.pointerId !== s.id) return
    const { iniciado, desde, hasta } = s
    terminar()
    if (iniciado && desde !== hasta) {
      alMoverRef.current(desde, hasta)
      setAnuncio(anuncioSoltado(hasta, cantidad))
    }
  }
  const alCancelarPuntero = (e) => {
    if (sesion.current && e.pointerId === sesion.current.id) terminar()
  }

  // ---- teclado ----
  const cancelarTeclado = (conAnuncio = true) => {
    if (sesion.current?.teclado) {
      terminar()
      if (conAnuncio) setAnuncio(anuncioCancelado)
    }
  }
  const mostrarTeclado = (s) => setEstado({ desde: s.desde, hasta: s.hasta, dy: s.centros[s.hasta] - s.centros[s.desde], alto: s.alto, origen: 'teclado' })
  const alTeclear = (i) => (e) => {
    const s = sesion.current?.teclado ? sesion.current : null
    const confirmar = e.key === ' ' || e.key === 'Enter'
    if (!s) {
      if (!confirmar) return
      e.preventDefault()
      const { centros, alto } = medir(i)
      sesion.current = { teclado: true, desde: i, hasta: i, centros, alto }
      mostrarTeclado(sesion.current)
      setAnuncio(anuncioTomado(i, cantidad))
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      s.hasta = Math.min(cantidad - 1, Math.max(0, s.hasta + (e.key === 'ArrowDown' ? 1 : -1)))
      mostrarTeclado(s)
      setAnuncio(anuncioMovimiento(s.hasta, cantidad))
    } else if (confirmar) {
      e.preventDefault()
      const { desde, hasta } = s
      terminar()
      if (desde !== hasta) alMoverRef.current(desde, hasta)
      setAnuncio(anuncioSoltado(hasta, cantidad))
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      cancelarTeclado()
    }
  }

  const propsAsa = (i) => ({
    tabIndex: 0,
    'aria-pressed': estado?.origen === 'teclado' && estado.desde === i,
    style: { touchAction: 'none' },
    onPointerDown: alPresionar(i),
    onPointerMove: alMoverPuntero,
    onPointerUp: alSoltarPuntero,
    onPointerCancel: alCancelarPuntero,
    onKeyDown: alTeclear(i),
    onKeyUp: (e) => {
      if (e.key === ' ') e.preventDefault()
    },
    onBlur: () => cancelarTeclado(false),
  })

  const estadoFila = (i) => {
    if (!estado) return {}
    const { desde, hasta, dy, alto } = estado
    if (i === desde) return { 'data-arrastre': 'tomada', style: { transform: `translateY(${dy}px)` } }
    const desp = desplazamientoFila(i, desde, hasta, alto)
    const atributos = {}
    if (desp !== 0) {
      atributos['data-arrastre'] = 'desplazada'
      atributos.style = { transform: `translateY(${desp}px)` }
    }
    if (i === hasta && hasta !== desde) atributos['data-destino'] = hasta > desde ? 'abajo' : 'arriba'
    return atributos
  }

  return { refFila, propsAsa, estadoFila, anuncio, anunciar: setAnuncio, arrastrando: Boolean(estado) }
}
