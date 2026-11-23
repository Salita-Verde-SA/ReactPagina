import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCierreConAtras } from '../../hooks/useCierreConAtras'
import { useDialogo } from '../../hooks/useDialogo'
import { useEsMovil } from '../../hooks/useEsMovil'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { FototecaService } from '../../services/fototecaService'
import { detectarDeslizamiento } from '../../utils/gestos'
import { fototecaTextos } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.visor

/**
 * Visor de fotos a pantalla completa (diálogo modal sobre vidrio). Foco atrapado y Escape (`useDialogo`, que además
 * devuelve el foco a la miniatura), botones etiquetados, flechas del teclado, deslizamiento horizontal táctil
 * (`detectarDeslizamiento`) y, en móvil, "atrás" del navegador cierra. El contador se anuncia con `aria-live`; la
 * leyenda se muestra como texto (nunca HTML). Precarga la foto siguiente y no anima con movimiento reducido.
 * El índice vive en el padre (`indice` / `onCambiar`).
 */
function VisorFotos({ fotos, indice, onCambiar, onCerrar }) {
  const reducido = usePrefiereMenosMovimiento()
  const movil = useEsMovil()
  const ref = useDialogo(true, onCerrar)
  // El marcador de historial se agrega después de montar: en desarrollo StrictMode monta, desmonta y vuelve a montar,
  // y el `history.back()` de esa limpieza dispararía un popstate tardío que cerraría el visor recién abierto.
  const [atrasListo, setAtrasListo] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setAtrasListo(true), 0)
    return () => clearTimeout(t)
  }, [])
  useCierreConAtras(movil && atrasListo, onCerrar)
  const toque = useRef(null)

  const total = fotos.length
  const foto = fotos[indice]
  const hayAnterior = indice > 0
  const haySiguiente = indice < total - 1
  const ir = (delta) => {
    const destino = indice + delta
    if (destino >= 0 && destino < total) onCambiar(destino)
  }

  useEffect(() => {
    const alTeclear = (e) => {
      if (e.key === 'ArrowLeft') ir(-1)
      else if (e.key === 'ArrowRight') ir(1)
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  })

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    const siguiente = fotos[indice + 1]
    if (siguiente) new Image().src = FototecaService.urlFoto(siguiente)
  }, [fotos, indice])

  if (!foto) return null

  const alAmbiguo = fototecaTextos.altSinLeyenda(indice + 1, total)
  const alTocar = (e) => {
    const t = e.touches[0]
    toque.current = { x: t.clientX, y: t.clientY, t: Date.now() }
  }
  const alSoltar = (e) => {
    const inicio = toque.current
    toque.current = null
    const t = e.changedTouches[0]
    if (!inicio || !t) return
    const gesto = detectarDeslizamiento(t.clientX - inicio.x, t.clientY - inicio.y, Date.now() - inicio.t)
    if (gesto === 'izquierda') ir(1)
    else if (gesto === 'derecha') ir(-1)
  }

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={T.titulo}
      className={`perfil-visor ui-vidrio${reducido ? ' perfil-visor--sin-movimiento' : ''}`}
    >
      <div className="perfil-visor__barra">
        <p className="perfil-visor__contador" aria-live="polite">
          {T.contador(indice + 1, total)}
        </p>
        <BotonCircular etiqueta={T.cerrar} icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
      </div>
      <div className="perfil-visor__escenario" data-testid="visor-escenario" onTouchStart={alTocar} onTouchEnd={alSoltar}>
        <BotonCircular
          etiqueta={T.anterior}
          icono="chevron"
          className="perfil-visor__flecha perfil-visor__flecha--atras ui-circular--atras"
          disabled={!hayAnterior}
          onClick={() => ir(-1)}
        />
        <img key={foto.id} className="perfil-visor__imagen" src={FototecaService.urlFoto(foto)} alt={foto.leyenda || alAmbiguo} />
        <BotonCircular
          etiqueta={T.siguiente}
          icono="chevron"
          className="perfil-visor__flecha perfil-visor__flecha--adelante"
          disabled={!haySiguiente}
          onClick={() => ir(1)}
        />
      </div>
      {foto.leyenda && <p className="perfil-visor__leyenda">{foto.leyenda}</p>}
    </div>,
    document.body
  )
}

export default VisorFotos
