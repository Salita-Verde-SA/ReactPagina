/**
 * Pista local de que el navegador tiene una sesión iniciada. La cookie de sesión es HttpOnly (el
 * JavaScript no puede verla), así que sin esta pista toda visita anónima haría un `GET /auth/validate`
 * que responde 401 y deja un error en la consola. Es solo una optimización: la autoridad es el servidor.
 */
const CLAVE = 'sesionPista'

export function hayPistaSesion() {
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

export function marcarSesion() {
  try {
    localStorage.setItem(CLAVE, '1')
  } catch {
    /* sin almacenamiento: se valida en cada visita solo si hay pista, es decir, nunca */
  }
}

export function olvidarSesion() {
  try {
    localStorage.removeItem(CLAVE)
  } catch {
    /* nada que olvidar */
  }
}
