/**
 * Valida el destino de `?redirect=` tras el login: solo rutas internas
 * (empiezan con `/`, no con `//` ni `/\`) para evitar redirecciones abiertas.
 */
export function rutaRedireccionSegura(valor, porDefecto = '/') {
  if (typeof valor !== 'string') return porDefecto
  if (!valor.startsWith('/') || valor.startsWith('//') || valor.startsWith('/\\')) return porDefecto
  return valor
}
