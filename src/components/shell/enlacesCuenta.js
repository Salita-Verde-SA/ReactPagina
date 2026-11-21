import { esAdmin, esGerente } from '../../utils/roles'

/** Enlaces de cuenta del usuario (menú de usuario y menú móvil): `[{ to, texto }]` según sus roles. */
export function enlacesCuenta(usuario) {
  return [
    { to: '/perfil', texto: 'Perfil' },
    { to: '/calendario', texto: 'Calendario' },
    { to: '/favoritos', texto: 'Mis likes' },
    { to: '/configuracion', texto: 'Configuración' },
    ...(esGerente(usuario) ? [{ to: '/vista-admin-boliche', texto: 'Panel de gerente' }] : []),
    ...(esAdmin(usuario) ? [{ to: '/vista-administrador', texto: 'Administrar plataforma' }] : []),
  ]
}
