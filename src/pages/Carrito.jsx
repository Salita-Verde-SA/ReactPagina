import { useState, useMemo, useEffect } from "react";
import CabeceraPagina from "../components/ui/CabeceraPagina";
import Pasos from "../components/ui/Pasos";
import Cantidad from "../components/ui/Cantidad";
import Campo from "../components/ui/Campo";
import Boton from "../components/ui/Boton";
import BotonCircular from "../components/ui/BotonCircular";
import EstadoVacio from "../components/ui/EstadoVacio";
import Esqueleto from "../components/ui/Esqueleto";
import Icono from "../components/ui/Icono";
import { TEXTOS } from "../utils/textos";

import "../css/paginas/carrito.css";
import { obtenerEvento } from "../services/eventosService";
import * as carritoLocal from "../services/carritoLocal";
import { urlPortada, formatearFechaEvento } from "../utils/imagenes";

const formatearPrecio = (valor) =>
  valor.toLocaleString("es-AR", { style: "currency", currency: "ARS" });

/** Texto de precio de una entrada: monto, "Gratis" o "No disponible" si el tipo ya no existe en el evento. */
const textoPrecio = (precio) =>
  precio === null ? "No disponible" : precio === 0 ? "Gratis" : formatearPrecio(precio);

const SECCIONES = ["orden", "envio", "confirmacion"];

const slug = (texto) => texto.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// --- Componente Principal del Carrito ---
// El carrito vive en el navegador (carritoLocal) hasta que la Fase 4 lo mueva al servidor.
// Los datos de cada evento (título, fecha, precios) se consultan por id a la API.
function Carrito() {
  // Estado para la sección activa
  const [seccionActiva, setSeccionActiva] = useState("orden"); // 'orden', 'envio', 'confirmacion'

  // Ítems del carrito local: { publicacionId, tipoEntrada, cantidad }
  const [items, setItems] = useState(() => carritoLocal.leer());
  // Detalle de cada evento por id: undefined = cargando, null = no disponible
  const [detalles, setDetalles] = useState({});

  // Errores de validación del envío (por campo)
  const [erroresEnvio, setErroresEnvio] = useState({});

  // Estado para el formulario de envío y regalos
  const [envioData, setEnvioData] = useState({
    correoPrincipal: "",
    regalos: {}, // Objeto para { ticketId: { correo: '', mensaje: '' } }
  });

  // --- CARGA DE EVENTOS DEL CARRITO ---
  const idsClave = [...new Set(items.map((i) => i.publicacionId))].sort().join(",");
  useEffect(() => {
    const controlador = new AbortController();
    const ids = idsClave ? idsClave.split(",") : [];
    ids
      .filter((id) => detalles[id] === undefined)
      .forEach((id) => {
        obtenerEvento(id, { signal: controlador.signal })
          .then((evento) => {
            if (!controlador.signal.aborted) setDetalles((previo) => ({ ...previo, [id]: evento }));
          })
          .catch((error) => {
            if (controlador.signal.aborted || error?.name === "AbortError") return;
            setDetalles((previo) => ({ ...previo, [id]: null }));
          });
      });
    return () => controlador.abort();
    // `detalles` se omite a propósito: solo interesa reaccionar a cambios en los ids del carrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsClave]);

  const cargando = idsClave.split(",").some((id) => id && detalles[id] === undefined);

  // Eventos del carrito con sus tipos de entrada reales
  const eventos = useMemo(() => {
    const porEvento = new Map();
    items.forEach((item) => {
      if (!porEvento.has(item.publicacionId)) porEvento.set(item.publicacionId, []);
      porEvento.get(item.publicacionId).push(item);
    });
    return [...porEvento]
      .filter(([id]) => detalles[id] !== undefined)
      .map(([id, lista]) => {
        const detalle = detalles[id];
        if (detalle === null) {
          return { id, disponible: false, nombre: "Evento", tipos: [] };
        }
        return {
          id,
          disponible: true,
          nombre: detalle.titulo,
          fecha: formatearFechaEvento(detalle.fechaEvento),
          horario: detalle.horaEvento ? `Horario: ${detalle.horaEvento} hs` : "",
          img: urlPortada(detalle),
          tipos: lista.map((item) => {
            const definicion = (detalle.tiposEntrada ?? []).find((t) => t.nombre === item.tipoEntrada);
            let precio = null;
            if (!detalle.cobraEntrada) precio = 0;
            else if (definicion) precio = Number(definicion.precio) || 0;
            return { id: `${id}-${slug(item.tipoEntrada)}`, nombre: item.tipoEntrada, precio, cantidad: item.cantidad };
          }),
        };
      });
  }, [items, detalles]);

  // --- CÁLCULOS DERIVADOS ---
  const resumenCompra = useMemo(() => {
    let total = 0;
    let cantidadTotal = 0;
    const detalleEventos = []; // Para el resumen en la sección Orden
    const entradasResumen = []; // Para la sección Confirmación
    const entradasParaEnvio = []; // Para la sección Envío

    eventos
      .filter((evento) => evento.disponible)
      .forEach((evento) => {
        const entradasDelEvento = [];
        evento.tipos
          .filter((tipo) => tipo.precio !== null && tipo.cantidad > 0)
          .forEach((tipo) => {
            const subtotal = tipo.precio * tipo.cantidad;
            total += subtotal;
            cantidadTotal += tipo.cantidad;
            entradasDelEvento.push({ id: tipo.id, tipo: tipo.nombre, cantidad: tipo.cantidad, subtotal });
            entradasResumen.push({
              id: tipo.id,
              evento: evento.nombre,
              tipo: tipo.nombre,
              cantidad: tipo.cantidad,
              precio: tipo.precio, // Precio unitario
            });
            // 1 tarjeta por cada entrada individual
            for (let i = 0; i < tipo.cantidad; i++) {
              entradasParaEnvio.push({
                id: `${tipo.id}-${i + 1}`,
                texto: `${evento.nombre} - ${tipo.nombre} (Entrada ${i + 1})`,
              });
            }
          });
        if (entradasDelEvento.length > 0) {
          detalleEventos.push({ id: evento.id, nombre: evento.nombre, entradas: entradasDelEvento });
        }
      });

    return {
      total,
      cantidadTotal,
      detalleEventos,
      entradasParaEnvio,
      entradasResumen,
      canProceed: cantidadTotal > 0,
    };
  }, [eventos]);

  // --- MANEJADORES DE EVENTOS ---

  // Suma o resta entradas en el carrito local; en 0 quita el ítem.
  const cambiarCantidad = (publicacionId, tipoEntrada, delta) => {
    const actual = items.find((i) => i.publicacionId === publicacionId && i.tipoEntrada === tipoEntrada)?.cantidad ?? 0;
    if (actual + delta <= 0) {
      setItems(carritoLocal.quitar(publicacionId, tipoEntrada));
    } else {
      setItems(carritoLocal.agregar({ publicacionId, tipoEntrada, cantidad: delta }));
    }
  };

  // Quita todos los ítems de un evento (p. ej. si ya no está disponible).
  const quitarEvento = (publicacionId) => {
    let restantes = items;
    items
      .filter((i) => i.publicacionId === publicacionId)
      .forEach((i) => {
        restantes = carritoLocal.quitar(i.publicacionId, i.tipoEntrada);
      });
    setItems(restantes);
  };

  // Manejador para los inputs de envío
  const handleEnvioChange = (e) => {
    const { name, value } = e.target;
    if (name === "correo-principal") {
      setEnvioData((prev) => ({ ...prev, correoPrincipal: value }));
    } else {
      // Inputs dinámicos de regalo: "correo-<idEntrada>" o "mensaje-<idEntrada>"
      const separador = name.indexOf("-");
      const campo = name.slice(0, separador);
      const ticketId = name.slice(separador + 1);
      setEnvioData((prev) => ({
        ...prev,
        regalos: {
          ...prev.regalos,
          [ticketId]: {
            ...prev.regalos[ticketId],
            [campo]: value,
          },
        },
      }));
    }
  };

  // Manejador para el botón de regalo
  const toggleRegalo = (ticketId) => {
    setEnvioData((prev) => {
      const nuevosRegalos = { ...prev.regalos };
      if (nuevosRegalos[ticketId]) {
        delete nuevosRegalos[ticketId];
      } else {
        nuevosRegalos[ticketId] = { correo: "", mensaje: "" };
      }
      return { ...prev, regalos: nuevosRegalos };
    });
  };

  // Manejador para el botón "Siguiente": valida el envío antes de avanzar
  const goToNextSection = (nextSectionId) => {
    if (seccionActiva === "envio") {
      const errores = {};
      if (!envioData.correoPrincipal) errores["correo-principal"] = "Ingresá tu correo para recibir las entradas.";
      for (const ticketId in envioData.regalos) {
        if (!envioData.regalos[ticketId].correo) {
          errores[`correo-${ticketId}`] = "Ingresá el correo de quien recibe esta entrada.";
        }
      }
      setErroresEnvio(errores);
      if (Object.keys(errores).length > 0) return;
    }
    setSeccionActiva(nextSectionId);
  };

  // --- RENDERIZADO ---
  // El pago queda deshabilitado hasta la Fase 4 (carrito y pagos en el servidor).
  const pasos = ["Orden", "Envío", "Confirmación", "Pago"];
  const indicePaso = Math.max(0, SECCIONES.indexOf(seccionActiva));
  const hayEntradas = resumenCompra.cantidadTotal > 0;

  const resumen = (
    <aside className="carrito-resumen" id="resumenFactura" aria-labelledby="titulo-resumen">
      <h2 id="titulo-resumen">Resumen de compra</h2>
      <div id="detalleFacturaEventos" className="carrito-resumen__eventos">
        {resumenCompra.detalleEventos.map((evento) => (
          <div className="carrito-resumen__evento" key={evento.id}>
            <p className="carrito-resumen__nombre">{evento.nombre}</p>
            {evento.entradas.map((e) => (
              <p className="carrito-resumen__linea" key={e.id}>
                <span>
                  {e.cantidad} × {e.tipo}
                </span>
                <span>{formatearPrecio(e.subtotal)}</span>
              </p>
            ))}
          </div>
        ))}
      </div>
      <p className="carrito-resumen__linea">
        <span>Cantidad total</span>
        <span id="cantidadTotal">{resumenCompra.cantidadTotal}</span>
      </p>
      <p className="carrito-resumen__linea carrito-resumen__total">
        <span>Total a pagar</span>
        <span id="totalFactura">{formatearPrecio(resumenCompra.total)}</span>
      </p>
    </aside>
  );

  return (
    <div className="ui-pagina carrito">
      <CabeceraPagina titulo="Carrito" />
      <Pasos pasos={pasos} actual={indicePaso} />

      {/* --- SECCIÓN 1: ORDEN --- */}
      <section id="orden" hidden={seccionActiva !== "orden"}>
        {cargando && <Esqueleto variante="tarjeta" lineas={2} etiqueta="Cargando carrito…" />}

        {!cargando && eventos.length === 0 && (
          <EstadoVacio
            icono="carrito-vacio"
            texto={TEXTOS.carritoVacio.texto}
            accion={{ texto: TEXTOS.carritoVacio.accion, to: "/buscar" }}
          />
        )}

        {!cargando && eventos.length > 0 && (
          <div className="carrito-grilla">
            <div className="carrito-items">
              {eventos.map((evento) =>
                evento.disponible ? (
                  <article className="carrito-item" key={evento.id}>
                    <div className="carrito-item__cabecera">
                      <img src={evento.img} alt={evento.nombre} className="carrito-item__foto" />
                      <div className="carrito-item__info">
                        <h3>{evento.nombre}</h3>
                        <p>{evento.fecha}</p>
                        {evento.horario && <p>{evento.horario}</p>}
                      </div>
                    </div>
                    <div className="carrito-item__tipos">
                      {evento.tipos.map((tipo) => (
                        <div className="carrito-tipo" key={tipo.id}>
                          <div className="carrito-tipo__texto">
                            <span className="carrito-tipo__nombre">{tipo.nombre}</span>
                            <span className="carrito-tipo__precio">{textoPrecio(tipo.precio)}</span>
                          </div>
                          <Cantidad
                            valor={tipo.cantidad}
                            min={0}
                            max={99}
                            etiqueta={tipo.nombre}
                            onCambio={(nueva) => cambiarCantidad(evento.id, tipo.nombre, nueva - tipo.cantidad)}
                          />
                        </div>
                      ))}
                    </div>
                  </article>
                ) : (
                  <article className="carrito-item carrito-item--agotado" key={evento.id}>
                    <p>Este evento ya no está disponible.</p>
                    <Boton variante="secundario" onClick={() => quitarEvento(evento.id)}>
                      Quitar del carrito
                    </Boton>
                  </article>
                )
              )}
            </div>

            {hayEntradas && (
              <div className="carrito-lateral">
                {resumen}
                <Boton variante="primario" onClick={() => goToNextSection("envio")} disabled={!resumenCompra.canProceed}>
                  Siguiente <Icono nombre="siguiente" />
                </Boton>
              </div>
            )}
          </div>
        )}
      </section>

      {/* --- SECCIÓN 2: ENVÍO --- */}
      <section id="envio" hidden={seccionActiva !== "envio"}>
        <div className="carrito-formulario">
          <h2>Datos de envío de entradas</h2>
          <form
            id="form-envio"
            className="ui-formulario"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              goToNextSection("confirmacion");
            }}
          >
            <Campo
              etiqueta="Tu correo electrónico"
              type="email"
              id="correo-principal"
              name="correo-principal"
              autoComplete="email"
              value={envioData.correoPrincipal}
              onChange={handleEnvioChange}
              error={erroresEnvio["correo-principal"]}
              required
            />
            <div id="tarjetas-entradas" className="carrito-entradas">
              {resumenCompra.entradasParaEnvio.map((entrada) => {
                const isRegalo = !!envioData.regalos[entrada.id];
                return (
                  <div className="carrito-regalo" id={entrada.id} key={entrada.id}>
                    <div className="carrito-regalo__fila">
                      <p>{entrada.texto}</p>
                      <BotonCircular
                        etiqueta={isRegalo ? "Cancelar regalo" : "Enviar como regalo"}
                        icono={isRegalo ? "cerrar" : "regalo"}
                        tamanio="sm"
                        aria-pressed={isRegalo}
                        onClick={() => toggleRegalo(entrada.id)}
                      />
                    </div>
                    {isRegalo && (
                      <div className="carrito-regalo__extra">
                        <Campo
                          etiqueta="Correo destinatario"
                          type="email"
                          name={`correo-${entrada.id}`}
                          value={envioData.regalos[entrada.id]?.correo ?? ""}
                          onChange={handleEnvioChange}
                          error={erroresEnvio[`correo-${entrada.id}`]}
                          required
                        />
                        <Campo
                          etiqueta="Mensaje personalizado"
                          as="textarea"
                          name={`mensaje-${entrada.id}`}
                          rows="2"
                          placeholder="¡Disfrutá el evento!"
                          value={envioData.regalos[entrada.id]?.mensaje ?? ""}
                          onChange={handleEnvioChange}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="carrito-acciones">
              <Boton variante="fantasma" onClick={() => setSeccionActiva("orden")}>
                <Icono nombre="volver" /> Volver
              </Boton>
              <Boton variante="primario" type="submit">
                Continuar a Confirmación <Icono nombre="siguiente" />
              </Boton>
            </div>
          </form>
        </div>
      </section>

      {/* --- SECCIÓN 3: CONFIRMACIÓN --- */}
      <section id="confirmacion" hidden={seccionActiva !== "confirmacion"}>
        <div className="carrito-formulario">
          <h2>Revisión final</h2>
          <div id="resumen-confirmacion" className="carrito-revision">
            {resumenCompra.entradasResumen.length > 0 ? (
              resumenCompra.entradasResumen.map((entrada) => (
                <div className="carrito-revision__fila" key={entrada.id}>
                  <div>
                    <strong>{entrada.evento}</strong>
                    <span>
                      {entrada.cantidad} × {entrada.tipo}
                    </span>
                  </div>
                  <span>{formatearPrecio(entrada.precio * entrada.cantidad)}</span>
                </div>
              ))
            ) : (
              <p>No hay entradas seleccionadas para confirmar.</p>
            )}
            {resumenCompra.entradasResumen.length > 0 && (
              <p className="carrito-revision__total">
                <span>Total a pagar</span>
                <span>{formatearPrecio(resumenCompra.total)}</span>
              </p>
            )}
          </div>
          {/* Pagos próximamente (Fase 4): sin integración de pago ni claves en el código */}
          <div className="carrito-acciones">
            <Boton variante="fantasma" onClick={() => setSeccionActiva("envio")}>
              <Icono nombre="volver" /> Volver
            </Boton>
            <Boton variante="primario" id="boton-confirmar" disabled>
              Pagos próximamente
            </Boton>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Carrito;
