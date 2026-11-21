import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import Icono from '../ui/Icono'
import Boton from '../ui/Boton'
import BotonCircular from '../ui/BotonCircular'
import '../../css/ui/feedback.css'

const ToastContext = createContext(null)

const ICONO_POR_TIPO = { exito: 'ok', error: 'error', aviso: 'alerta', info: 'info' }
const DURACION = 4000
const DURACION_ERROR = 6000

/** Un aviso: se cierra solo; el mouse o el foco pausan el conteo y al salir sigue con el tiempo restante. */
function Aviso({ aviso, alCerrar }) {
  const { id, tipo, texto, accion, duracion } = aviso
  const restante = useRef(duracion)
  const inicio = useRef(0)
  const temporizador = useRef(null)

  const arrancar = useCallback(() => {
    clearTimeout(temporizador.current)
    inicio.current = Date.now()
    temporizador.current = setTimeout(() => alCerrar(id), restante.current)
  }, [alCerrar, id])

  const pausar = useCallback(() => {
    if (!temporizador.current) return
    clearTimeout(temporizador.current)
    temporizador.current = null
    restante.current = Math.max(0, restante.current - (Date.now() - inicio.current))
  }, [])

  useEffect(() => {
    arrancar()
    return () => clearTimeout(temporizador.current)
  }, [arrancar])

  const reanudar = () => {
    if (!temporizador.current) arrancar()
  }

  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={`ui-toast ui-vidrio-menu ui-toast--${tipo}`}
      onMouseEnter={pausar}
      onMouseLeave={reanudar}
      onFocus={pausar}
      onBlur={reanudar}
    >
      <span className="ui-toast__icono">
        <Icono nombre={ICONO_POR_TIPO[tipo] ?? 'info'} />
      </span>
      <p className="ui-toast__texto">{texto}</p>
      {accion && (
        <Boton
          variante="fantasma"
          onClick={() => {
            accion.onClick?.()
            alCerrar(id)
          }}
        >
          {accion.texto}
        </Boton>
      )}
      <BotonCircular etiqueta="Cerrar aviso" icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={() => alCerrar(id)} />
    </div>
  )
}

/**
 * Avisos efímeros (glass): `useToast().avisar({ texto, tipo = 'info' | 'exito' | 'error' | 'aviso', accion?, duracion? })`.
 * Abajo al centro en móvil y abajo a la derecha en escritorio.
 */
export function ToastProvider({ children }) {
  const [avisos, setAvisos] = useState([])
  const siguienteId = useRef(0)

  const cerrar = useCallback((id) => setAvisos((previos) => previos.filter((a) => a.id !== id)), [])
  const avisar = useCallback(({ texto, tipo = 'info', accion, duracion }) => {
    siguienteId.current += 1
    const id = siguienteId.current
    setAvisos((previos) => [...previos, { id, texto, tipo, accion, duracion: duracion ?? (tipo === 'error' ? DURACION_ERROR : DURACION) }])
    return id
  }, [])

  const valor = useMemo(() => ({ avisar, cerrar }), [avisar, cerrar])

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="ui-toasts">
        {avisos.map((aviso) => (
          <Aviso key={aviso.id} aviso={aviso} alCerrar={cerrar} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

const SIN_PROVEEDOR = { avisar: () => null, cerrar: () => {} }

/** Hook de avisos. Fuera del proveedor no hace nada (así los componentes se prueban sin él). */
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext) ?? SIN_PROVEEDOR
}

export { ToastContext }
