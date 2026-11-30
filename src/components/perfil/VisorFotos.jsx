import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { useCierreConAtras } from '../../hooks/useCierreConAtras'
import { useDialogo } from '../../hooks/useDialogo'
import { useEntradaTactil } from '../../hooks/useEntradaTactil'
import { useEscritorio } from '../../hooks/useEscritorio'
import { useEsMovil } from '../../hooks/useEsMovil'
import { useInteraccionesFoto } from '../../hooks/useInteraccionesFoto'
import { useMeGustaFoto } from '../../hooks/useMeGustaFoto'
import { useUltimoComentarioFoto } from '../../hooks/useUltimoComentarioFoto'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { FototecaService } from '../../services/fototecaService'
import { posicionesCoverflow } from '../../utils/coverflow'
import { decidirSoltar, desplazamientoCierre, detectarDeslizamiento, opacidadFondo } from '../../utils/gestos'
import { fototecaInteraccionesTextos, fototecaTextos, textoDeError } from '../../utils/textos'
import { useToast } from '../feedback/Toast'
import BotonCircular from '../ui/BotonCircular'
import Avatar from '../ui/Avatar'
import CampoPildora from '../ui/CampoPildora'
import Icono from '../ui/Icono'
import NombreUsuario from '../ui/NombreUsuario'
import AccionesFoto from './AccionesFoto'
import AmigosMeGustaFoto from './AmigosMeGustaFoto'
import ConteoComentariosFoto from './ConteoComentariosFoto'
import ConteoMeGustaFoto from './ConteoMeGustaFoto'
import HojaComentariosFoto from './HojaComentariosFoto'
import HojaMeGustaFoto from './HojaMeGustaFoto'
import MenuFoto from './MenuFoto'
import PanelComentariosFoto from './PanelComentariosFoto'
import '../../css/paginas/perfil.css'

const T = fototecaTextos.visor
const TI = fototecaInteraccionesTextos

/** Quién subió las fotos: píldora de vidrio sobre la foto con avatar + nombre + @usuario (+ tick). Enlaza a su perfil y cierra el visor. */
function ChipAutor({ autor, onCerrar }) {
  const destino = autor.propio || !autor.username ? '/perfil' : `/perfil/${autor.username}`
  return (
    <Link to={destino} className="perfil-visor__autor" onClick={onCerrar}>
      <Avatar src={autor.foto} nombre={autor.nombre} tamanio="xs" />
      <span className="perfil-visor__autor-textos">
        <strong>{autor.nombre}</strong>
        {autor.username && <NombreUsuario verificado={autor.verificado === true}>@{autor.username}</NombreUsuario>}
      </span>
    </Link>
  )
}

/**
 * Visor de un álbum: carrusel "coverflow" a pantalla completa (diálogo modal sobre vidrio). La foto activa va grande
 * al centro y solo se dibujan ella y 2 vecinas por lado (`posicionesCoverflow`), más chicas, giradas hacia el centro y
 * atenuadas; tocar una vecina la trae al centro. Atrás, el fondo es la propia foto muy desenfocada. Foco atrapado y
 * Escape (`useDialogo`, que devuelve el foco a quien lo abrió), botones etiquetados (deshabilitados en los extremos),
 * flechas del teclado, deslizamiento horizontal táctil y, en móvil, "atrás" del navegador cierra. El contador se
 * anuncia con `aria-live`; la descripción es texto (nunca HTML). Con movimiento reducido no hay giro 3D, solo un
 * fundido. `titulo` (opcional) es el del álbum; `autor` (`{nombre, username, foto, verificado, propio}`) es quien subió las fotos y su chip va en la esquina superior derecha de la foto activa (en las vecinas no se dibuja). El índice vive en el padre (`indice` / `onCambiar`). La dueña
 * (`propia`) agrega o edita la descripción (140) bajo la foto con el lápiz: `onLeyenda(fotoId, texto)`; Enter guarda,
 * Escape cancela sin cerrar el visor. Con `duenioId` (dueño de las fotos) la foto activa suma me gusta y comentarios:
 * la pila de amigos a los que les gustó, el corazón y "Comentarios" en la fila bajo la foto, y para la dueña "Les gustó"
 * y cerrar comentarios en el menú. Con una hoja abierta las flechas y Escape son de la hoja.
 */
function VisorFotos({ fotos, indice, onCambiar, onCerrar, propia = false, onLeyenda, onEditarFoto, onMover, onEliminar, titulo = null, autor = null, duenioId = null, comentarioInicial = null }) {
  const reducido = usePrefiereMenosMovimiento()
  const tactil = useEntradaTactil()
  const movil = useEsMovil()
  // Con una hoja abierta (comentarios o "Les gustó") Escape cierra solo la hoja: el visor se queda.
  const [hoja, setHoja] = useState(null) // 'comentarios' | 'megusta'
  const hojaAbierta = useRef(null)
  hojaAbierta.current = hoja
  // Escritorio (>= 1024 px): los comentarios son una columna integrada al lado de la foto activa; en móvil, la hoja.
  const escritorio = useEscritorio()
  const columnaAbierta = hoja === 'comentarios' && escritorio
  const [columnaMontada, setColumnaMontada] = useState(false)
  const botonComentarios = useRef(null)
  const cerrarColumnaRef = useRef(null)
  // Escape cierra primero la hoja o la columna abierta; recién el siguiente cierra el visor.
  const ref = useDialogo(
    true,
    () => {
      if (cerrarColumnaRef.current) cerrarColumnaRef.current()
      else if (!hojaAbierta.current) onCerrar()
    },
    { focoInicial: 'contenedor' }
  )
  const [enfocarCompositor, setEnfocarCompositor] = useState(false)
  // Enlace de una notificación de comentario: al estar listas las interacciones de la foto abierta se abren los
  // comentarios una sola vez y, si se conoce, se resalta ese comentario (`resaltarInicial`).
  const [resaltarInicial, setResaltarInicial] = useState(null)
  const abrioComentarioInicial = useRef(false)
  const [versionPrevia, setVersionPrevia] = useState(0)
  const abrirComentarios = (enfocar = false) => {
    setEnfocarCompositor(enfocar)
    setHoja('comentarios')
  }
  // Al cerrar los comentarios se refresca la vista previa (puede haberse publicado o borrado algo).
  const cerrarHoja = () => {
    setHoja(null)
    setVersionPrevia((v) => v + 1)
  }
  // La columna se cierra con su animación y el foco vuelve al botón "Comentarios".
  const cerrarColumna = () => {
    cerrarHoja()
    requestAnimationFrame(() => botonComentarios.current?.focus())
  }
  cerrarColumnaRef.current = columnaAbierta ? cerrarColumna : null
  useEffect(() => {
    if (columnaAbierta) {
      setColumnaMontada(true)
      return undefined
    }
    if (!columnaMontada) return undefined
    const t = setTimeout(() => setColumnaMontada(false), 320)
    return () => clearTimeout(t)
  }, [columnaAbierta, columnaMontada])
  const mostrarColumna = columnaAbierta || (columnaMontada && !reducido)
  // El marcador de historial se agrega después de montar: en desarrollo StrictMode monta, desmonta y vuelve a montar,
  // y el `history.back()` de esa limpieza dispararía un popstate tardío que cerraría el visor recién abierto.
  const [atrasListo, setAtrasListo] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setAtrasListo(true), 0)
    return () => clearTimeout(t)
  }, [])
  useCierreConAtras(movil && atrasListo, onCerrar)
  const toque = useRef(null)
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [leyendaAbierta, setLeyendaAbierta] = useState(false)

  const total = fotos.length
  const foto = fotos[indice]

  // Me gusta y comentarios de la foto activa (solo con `duenioId`): una consulta por foto, con caché por id.
  const { avisar } = useToast()
  const [sinAcceso, setSinAcceso] = useState(null) // id de la foto que dejó de estar disponible
  const inter = useInteraccionesFoto(duenioId, foto?.id, { activo: Boolean(duenioId && foto) })
  const meGustaFoto = useMeGustaFoto({
    duenioId,
    fotoId: foto?.id,
    datos: inter.datos,
    parchar: inter.parchar,
    onError: () => avisar({ tipo: 'error', texto: TI.errorMeGusta }),
    onNoDisponible: () => setSinAcceso(foto?.id),
  })
  useEffect(() => {
    if (!comentarioInicial || abrioComentarioInicial.current || inter.estado !== 'ok') return
    abrioComentarioInicial.current = true
    setResaltarInicial(comentarioInicial.resaltar ?? null)
    setEnfocarCompositor(false)
    setHoja('comentarios')
  })
  const noDisponible = inter.estado === 'noDisponible' || (Boolean(foto) && sinAcceso === foto.id)
  const interaccionesListas = Boolean(duenioId) && inter.estado === 'ok' && !noDisponible
  const puedeComentar = interaccionesListas && !inter.datos?.comentariosCerrados
  const previa = useUltimoComentarioFoto(duenioId, foto?.id, { activo: puedeComentar, version: versionPrevia })
  const alternarComentarios = async () => {
    const cerrar = !inter.datos.comentariosCerrados
    const ok = await inter.cerrarComentarios(cerrar)
    avisar(ok ? { tipo: 'exito', texto: cerrar ? TI.menu.cerrados : TI.menu.abiertos } : { tipo: 'error', texto: TI.menu.errorCerrar })
  }
  // La capsula es solo de la descripcion: la dueña siempre (con el lapiz); un tercero solo si hay texto.
  const pildora = Boolean(foto?.leyenda) || propia
  const hayAnterior = indice > 0
  const haySiguiente = indice < total - 1
  const ir = (delta) => {
    const destino = indice + delta
    if (destino >= 0 && destino < total) {
      setEditando(false)
      setLeyendaAbierta(false)
      setResaltarInicial(null)
      onCambiar(destino)
    }
  }

  const abrirEdicion = () => {
    setValor(foto?.leyenda ?? '')
    setError('')
    setEditando(true)
  }
  const cerrarEdicion = () => setEditando(false)
  const guardar = async (evento) => {
    evento?.preventDefault()
    const nuevo = valor.trim()
    if (nuevo === (foto.leyenda ?? '')) {
      cerrarEdicion()
      return
    }
    setGuardando(true)
    try {
      await onLeyenda(foto.id, nuevo)
      setError('')
      cerrarEdicion()
    } catch (e) {
      setError(textoDeError(e, T.errorDescripcion))
    } finally {
      setGuardando(false)
    }
  }
  useEffect(() => {
    const alTeclear = (e) => {
      if (hojaAbierta.current || /^(INPUT|TEXTAREA)$/.test(e.target?.tagName)) return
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

  if (!foto) return null

  const alAmbiguo = fototecaTextos.altSinLeyenda(indice + 1, total)
  // Táctil: tocar el tercio izquierdo/derecho del escenario retrocede/avanza (como historias). El centro, los botones
  // y los enlaces (vecinas, chip del autor, menú "•••") conservan su propio comportamiento.
  const alClicEscenario = (e) => {
    if (!tactil || e.target.closest?.('button, a, input, textarea, [role="menu"], .perfil-visor__debajo')) return
    const caja = e.currentTarget.getBoundingClientRect()
    if (!caja.width) return
    const fraccion = (e.clientX - caja.left) / caja.width
    if (fraccion < 0.35) ir(-1)
    else if (fraccion > 0.65) ir(1)
  }
  // Gestos táctiles: horizontal = foto anterior o siguiente; hacia abajo = cerrar (la foto sigue al dedo y el fondo se
  // desvanece, salvo con movimiento reducido); hacia arriba = abrir los comentarios. Con una hoja abierta o editando
  // la descripción no se interpretan.
  const alTocar = (e) => {
    const t = e.touches[0]
    toque.current = { x: t.clientX, y: t.clientY, t: Date.now(), vertical: false }
  }
  const restablecerArrastre = (conTransicion) => {
    const el = ref.current
    if (!el) return
    if (conTransicion) {
      el.classList.add('perfil-visor--vuelve')
      setTimeout(() => el.classList.remove('perfil-visor--vuelve'), 220)
    }
    el.style.removeProperty('--visor-dy')
    el.style.removeProperty('--visor-fondo')
  }
  const alMover = (e) => {
    const inicio = toque.current
    const t = e.touches[0]
    if (!inicio || !t || reducido || hojaAbierta.current || editando) return
    const dx = t.clientX - inicio.x
    const dy = t.clientY - inicio.y
    if (!inicio.vertical && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) inicio.vertical = true
    if (inicio.vertical && ref.current) {
      ref.current.style.setProperty('--visor-dy', `${desplazamientoCierre(dy)}px`)
      ref.current.style.setProperty('--visor-fondo', String(opacidadFondo(dy)))
    }
  }
  const alSoltar = (e) => {
    const inicio = toque.current
    toque.current = null
    const t = e.changedTouches[0]
    if (!inicio || !t) return
    const dx = t.clientX - inicio.x
    const dy = t.clientY - inicio.y
    const dt = Date.now() - inicio.t
    if (hojaAbierta.current || editando) return
    const accion = decidirSoltar(dx, dy, dt)
    if (accion === 'cerrar') {
      restablecerArrastre(false)
      onCerrar()
      return
    }
    restablecerArrastre(inicio.vertical && !reducido)
    if (accion === 'comentarios') {
      if (interaccionesListas) abrirComentarios(false)
      return
    }
    const gesto = detectarDeslizamiento(dx, dy, dt)
    if (gesto === 'izquierda') ir(1)
    else if (gesto === 'derecha') ir(-1)
  }

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={T.titulo}
      className={`perfil-visor ui-vidrio${reducido ? ' perfil-visor--sin-movimiento' : ''}${columnaAbierta ? ' perfil-visor--comentarios' : ''}`}
    >
      <div
        className="perfil-visor__fondo"
        aria-hidden="true"
        style={{ backgroundImage: `url(${FototecaService.urlFoto(foto)})` }}
      />
      <div className="perfil-visor__barra">
        <BotonCircular etiqueta={T.cerrar} icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
        <div className="perfil-visor__datos">
          {titulo && <p className="perfil-visor__titulo">{titulo}</p>}
          {autor?.username && <p className="perfil-visor__duenio">{T.deUsuario(autor.username)}</p>}
          <p className="perfil-visor__contador" aria-live="polite">
            {T.contador(indice + 1, total)}
          </p>
        </div>
      </div>
      <div className="perfil-visor__escenario" data-testid="visor-escenario" onTouchStart={alTocar} onTouchMove={alMover} onTouchEnd={alSoltar} onTouchCancel={() => { toque.current = null; restablecerArrastre(true) }} onClick={alClicEscenario}>
        <button
          type="button"
          aria-label={T.anterior}
          className="perfil-visor__flecha perfil-visor__flecha--atras"
          disabled={!hayAnterior}
          onClick={() => ir(-1)}
        >
          <Icono nombre="chevron-izq" />
        </button>
        <div className="perfil-visor__carrusel">
          <div
            className="perfil-visor__reflejo"
            aria-hidden="true"
            style={{ backgroundImage: `url(${FototecaService.urlFoto(foto)})` }}
          />
          {posicionesCoverflow(indice, total).map(({ indice: i, desfase }) => {
            const f = fotos[i]
            const imagen = (
              <img
                src={FototecaService.urlFoto(f)}
                alt={desfase === 0 ? f.leyenda || alAmbiguo : ''}
                draggable="false"
              />
            )
            return desfase === 0 ? (
              <div key={f.id} className="perfil-visor__tarjeta" data-desfase="0">
                {imagen}
                {interaccionesListas && (meGustaFoto.cantidad > 0 || inter.datos?.comentarios > 0) && (
                  <div className="perfil-visor__contadores">
                    <ConteoMeGustaFoto cantidad={meGustaFoto.cantidad} onAbrir={propia ? () => setHoja('megusta') : undefined} />
                    <ConteoComentariosFoto cantidad={inter.datos?.comentarios} onAbrir={() => abrirComentarios(false)} />
                  </div>
                )}
                {propia && (
                  <div className="perfil-visor__izquierda">
                    {propia && (
                      <MenuFoto
                        onEditarFoto={() => onEditarFoto?.(f)}
                        onEditarDescripcion={abrirEdicion}
                        onMover={onMover ? () => onMover(f) : undefined}
                        onEliminar={() => onEliminar?.(f)}
                        onLesGusto={interaccionesListas ? () => setHoja('megusta') : undefined}
                        onAlternarComentarios={interaccionesListas ? alternarComentarios : undefined}
                        comentariosCerrados={Boolean(inter.datos?.comentariosCerrados)}
                      />
                    )}
                  </div>
                )}
                {autor && <ChipAutor autor={autor} onCerrar={onCerrar} />}
              </div>
            ) : (
              <button
                key={f.id}
                type="button"
                tabIndex={-1}
                className="perfil-visor__tarjeta"
                data-desfase={desfase}
                aria-label={T.irA(i + 1, total)}
                onClick={() => ir(desfase)}
              >
                {imagen}
              </button>
            )
          })}
            {mostrarColumna && duenioId && (
              <PanelComentariosFoto
                key={foto.id}
                duenioId={duenioId}
                fotoId={foto.id}
                esDuenio={propia}
                autor={autor}
                leyenda={foto.leyenda}
                abierta={columnaAbierta}
                resaltar={resaltarInicial}
                onCerrar={cerrarColumna}
                onNoDisponible={() => {
                  cerrarHoja()
                  setSinAcceso(foto.id)
                }}
                onCambio={(delta) => inter.parchar((d) => ({ ...d, comentarios: Math.max(0, (d.comentarios ?? 0) + delta) }))}
              />
            )}
            {(pildora || duenioId) && (
              <div className="perfil-visor__debajo">
                {interaccionesListas && <AmigosMeGustaFoto amigos={inter.datos.amigosMeGusta} />}
                {(pildora || (puedeComentar && previa.listo)) && (
                  <div className="perfil-visor__textos">
                {pildora && propia && editando && (
                  <CampoPildora
                    variante="foto"
                    className="perfil-visor__edicion"
                    etiqueta={T.campoDescripcion}
                    placeholder={T.placeholderDescripcion}
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    maxLength={140}
                    contadorDesde={120}
                    error={error}
                    disabled={guardando}
                    autoFocus
                    onEnviar={guardar}
                    onCancelar={cerrarEdicion}
                    inicio={
                      autor && (
                        <span className="perfil-visor__pildora-avatar" aria-hidden="true">
                          <Avatar src={autor.foto} nombre={autor.nombre} tamanio="xs" />
                        </span>
                      )
                    }
                    acciones={
                      <>
                        <button type="button" className="perfil-visor__lapiz" aria-label={T.guardarDescripcion} onClick={guardar} disabled={guardando}>
                          <Icono nombre="check" />
                        </button>
                        <button type="button" className="perfil-visor__lapiz" aria-label={T.cancelar} onClick={cerrarEdicion} disabled={guardando}>
                          <Icono nombre="cerrar" />
                        </button>
                      </>
                    }
                  />
                )}
                {pildora && !(propia && editando) && (
                  <div className="perfil-visor__pildora" data-abierta={leyendaAbierta}>
                    {autor && (
                      <span className="perfil-visor__pildora-avatar" aria-hidden="true">
                        <Avatar src={autor.foto} nombre={autor.nombre} tamanio="xs" />
                      </span>
                    )}
                    <p
                      className={`perfil-visor__leyenda${foto.leyenda ? '' : ' perfil-visor__leyenda--vacia'}`}
                      title={foto.leyenda || undefined}
                      onClick={() => foto.leyenda && setLeyendaAbierta((v) => !v)}
                    >
                      {foto.leyenda || T.agregarDescripcion}
                    </p>
                    {propia && (
                      <button type="button" className="perfil-visor__lapiz" aria-label={T.cambiarDescripcion} onClick={abrirEdicion}>
                        <Icono nombre="editar" />
                      </button>
                    )}
                  </div>
                )}
                {puedeComentar && previa.listo && (
                  <button type="button" className="perfil-visor__pildora perfil-visor__pildora--comentar" onClick={() => abrirComentarios(true)}>
                    <span className="perfil-visor__leyenda">
                      {previa.ultimo ? TI.previa.comentario(previa.ultimo.autor?.username || previa.ultimo.autor?.nombre, previa.ultimo.texto) : TI.previa.vacio}
                    </span>
                  </button>
                )}
                  </div>
                )}
                {interaccionesListas && (
                  <AccionesFoto
                    meGusta={meGustaFoto.meGusta}
                    onMeGusta={meGustaFoto.alternar}
                    refComentarios={botonComentarios}
                    onComentarios={() => abrirComentarios(false)}
                  />
                )}
                {duenioId && noDisponible && (
                  <p className="perfil-visor__nodisponible" role="status">
                    {TI.noDisponible}
                  </p>
                )}
              </div>
            )}
        </div>
        <button
          type="button"
          aria-label={T.siguiente}
          className="perfil-visor__flecha perfil-visor__flecha--adelante"
          disabled={!haySiguiente}
          onClick={() => ir(1)}
        >
          <Icono nombre="chevron" />
        </button>
      </div>
      {hoja === 'comentarios' && !escritorio && duenioId && (
        <HojaComentariosFoto
          duenioId={duenioId}
          fotoId={foto.id}
          esDuenio={propia}
          enfocarCompositor={enfocarCompositor}
          resaltar={resaltarInicial}
          onCambio={(delta) => inter.parchar((d) => ({ ...d, comentarios: Math.max(0, (d.comentarios ?? 0) + delta) }))}
          onCerrar={cerrarHoja}
          onNoDisponible={() => {
            cerrarHoja()
            setSinAcceso(foto.id)
          }}
        />
      )}
      {hoja === 'megusta' && duenioId && <HojaMeGustaFoto duenioId={duenioId} fotoId={foto.id} onCerrar={() => setHoja(null)} />}
    </div>,
    document.body
  )
}

export default VisorFotos
