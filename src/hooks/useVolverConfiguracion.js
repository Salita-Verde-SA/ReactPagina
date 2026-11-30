import { useAuth } from './useAuth'

/**
 * Destino del enlace "Volver" de las páginas que cuelgan de Configuración pero también se leen sin sesión
 * (políticas): con sesión vuelve a Configuración; sin sesión, al inicio.
 */
export function useVolverConfiguracion() {
  const { autenticado } = useAuth()
  return autenticado
    ? { volverA: '/configuracion', volverTexto: 'Volver a configuración' }
    : { volverA: '/', volverTexto: 'Volver al inicio' }
}
