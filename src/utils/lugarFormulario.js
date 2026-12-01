/** Cuerpo de `PUT /lugares/{id}` (LugarRequest) desde el formulario; las coordenadas se reenvían tal cual para no invalidar la ubicación. */
export function cuerpoLugar(lugar, f) {
  return {
    nombre: f.nombre.trim(),
    direccion: f.direccion.trim(),
    localidad: f.localidad,
    tipo: f.tipo,
    latitud: lugar.latitud ?? null,
    longitud: lugar.longitud ?? null,
    horarios: f.horarios.filter((h) => h.apertura || h.cierre).map(({ dia, apertura, cierre }) => ({ dia, apertura, cierre })),
    capacidad: f.capacidad === '' ? null : Number(f.capacidad),
    generos: f.generos,
    descripcion: f.descripcion.trim(),
    telefono: f.telefono.trim(),
    email: f.email.trim(),
    sitioWeb: f.sitioWeb.trim(),
  }
}
