/**
 * Detección de roles. Única fuente de verdad: el array `roles` del usuario que devuelven
 * `/auth/validate` y `/auth/me` (`USER`, `GERENTE`, `ADMIN`). Los campos legacy
 * (`admin`, `rol`, `esAdmin`, `administradorId`) se ignoran a propósito.
 */

export function tieneRol(usuario, rol) {
  return Array.isArray(usuario?.roles) && usuario.roles.includes(rol)
}

/** Gerente de un lugar/boliche (panel del boliche, crear eventos). */
export function esGerente(usuario) {
  return tieneRol(usuario, 'GERENTE')
}

/** Administrador de la plataforma (verificación de lugares, gestión de cuentas). */
export function esAdmin(usuario) {
  return tieneRol(usuario, 'ADMIN')
}
