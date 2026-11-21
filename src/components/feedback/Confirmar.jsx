import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import DialogoConfirmacion from './DialogoConfirmacion'

const ConfirmarContext = createContext(null)

/**
 * Proveedor de confirmaciones: `const confirmar = useConfirmar()` y
 * `if (await confirmar({ titulo, mensaje, textoConfirmar, destructivo })) { ... }`.
 * Reemplaza al `confirm()` nativo del navegador.
 */
export function ConfirmarProvider({ children }) {
  const [opciones, setOpciones] = useState(null)
  const resolver = useRef(null)

  const confirmar = useCallback(
    (nuevas) =>
      new Promise((resolve) => {
        resolver.current = resolve
        setOpciones(nuevas)
      }),
    []
  )

  const cerrar = (resultado) => {
    resolver.current?.(resultado)
    resolver.current = null
    setOpciones(null)
  }

  const valor = useMemo(() => confirmar, [confirmar])

  return (
    <ConfirmarContext.Provider value={valor}>
      {children}
      <DialogoConfirmacion
        abierto={opciones !== null}
        {...(opciones ?? {})}
        onConfirmar={() => cerrar(true)}
        onCancelar={() => cerrar(false)}
      />
    </ConfirmarContext.Provider>
  )
}

/** Hook de confirmación. Fuera del proveedor resuelve `false` (nunca confirma por su cuenta). */
// eslint-disable-next-line react-refresh/only-export-components
export function useConfirmar() {
  return useContext(ConfirmarContext) ?? (() => Promise.resolve(false))
}
