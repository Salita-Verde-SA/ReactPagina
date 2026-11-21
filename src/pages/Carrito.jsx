import React, { useState, useMemo, useEffect, useContext } from "react";
import { Link } from "react-router-dom";
import { ModalContext } from "../context/ModalContext";

import "../css/paginas/carrito.css";
import { obtenerEvento } from "../services/eventosService";
import * as carritoLocal from "../services/carritoLocal";
import { urlPortada, formatearFechaEvento } from "../utils/imagenes";

const formatearPrecio = (valor) =>
  valor.toLocaleString("es-AR", { style: "currency", currency: "ARS" });

/** Texto de precio de una entrada: monto, "Gratis" o "No disponible" si el tipo ya no existe en el evento. */
const textoPrecio = (precio) =>
  precio === null ? "No disponible" : precio === 0 ? "Gratis" : formatearPrecio(precio);

const slug = (texto) => texto.toLowerCase().replace(/[^a-z0-9]+/g, "-");

// --- Componente Principal del Carrito ---
// El carrito vive en el navegador (carritoLocal) hasta que la Fase 4 lo mueva al servidor.
// Los datos de cada evento (título, fecha, precios) se consultan por id a la API.
function Carrito() {
  const { showModal } = useContext(ModalContext);

  // Estado para la sección activa
  const [seccionActiva, setSeccionActiva] = useState("orden"); // 'orden', 'envio', 'confirmacion'

  // Ítems del carrito local: { publicacionId, tipoEntrada, cantidad }
  const [items, setItems] = useState(() => carritoLocal.leer());
  // Detalle de cada evento por id: undefined = cargando, null = no disponible
  const [detalles, setDetalles] = useState({});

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

  // Manejador para el botón "Siguiente"
  const goToNextSection = (nextSectionId) => {
    if (seccionActiva === "envio") {
      if (!envioData.correoPrincipal) {
        showModal(
          "Correo Requerido",
          "Por favor, ingresa tu correo electrónico para recibir las entradas.",
          "warning"
        );
        return;
      }
      for (const ticketId in envioData.regalos) {
        if (!envioData.regalos[ticketId].correo) {
          const entrada = resumenCompra.entradasParaEnvio.find((e) => e.id === ticketId);
          showModal(
            "Correo de Regalo Requerido",
            `Por favor, ingresa el correo para la entrada ${entrada ? entrada.texto : ticketId}.`,
            "warning"
          );
          return;
        }
      }
    }
    setSeccionActiva(nextSectionId);
  };

  // --- RENDERIZADO ---
  // El pago queda deshabilitado hasta la Fase 4 (carrito y pagos en el servidor).
  const secciones = [
    { id: "orden", texto: "Orden" },
    { id: "envio", texto: "Envío" },
    { id: "confirmacion", texto: "Confirmación" },
    { id: "pago", texto: "Pago" },
  ];

  return (
    <>
      <div className="contenedor-principal">
        <div className="contenedor-botones">
          <div className="nav-buttons">
            {secciones.map((sec) => (
              <button
                key={sec.id}
                className={`button ${seccionActiva === sec.id ? "activo" : ""}`}
                disabled={
                  sec.id === "pago" ||
                  (sec.id !== "orden" && !resumenCompra.canProceed)
                }
                onClick={() => setSeccionActiva(sec.id)}
              >
                <span className="contenido-button">
                  {sec.texto}
                  {sec.id === "pago" && (
                    <>
                      {" "}
                      <small className="nav-proximamente">Próximamente</small>
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* --- SECCIÓN 1: ORDEN --- */}
        <section
          id="orden"
          className={`seccion ${seccionActiva !== "orden" ? "oculto" : ""}`}
        >
          <div id="carrito" className="contenedor-dinamico">
            <div className="contenedor-carrito">
              <h2 className="titulo-carrito">Carrito</h2>

              {cargando && (
                <div className="carrito-vacio-mensaje" role="status">
                  Cargando carrito…
                </div>
              )}

              {!cargando && eventos.length === 0 && (
                <div className="carrito-vacio-mensaje">
                  <i className="bi bi-cart-x"></i> Tu carrito está vacío.{" "}
                  <Link to="/">Explorar eventos</Link>
                </div>
              )}

              {eventos.map((evento) =>
                evento.disponible ? (
                  <div className="box-event" key={evento.id}>
                    <div className="tarjeta-evento">
                      <img src={evento.img} alt={evento.nombre} className="img-event" />
                      <div className="informacion-event">
                        <h2 className="description-event name-event">{evento.nombre}</h2>
                        <h4 className="description-event">{evento.fecha}</h4>
                        <h4 className="description-event">{evento.horario}</h4>
                      </div>
                    </div>
                    <div className="seleccion-tickets">
                      {evento.tipos.map((tipo) => (
                        <div className="opciones-tickets" key={tipo.id}>
                          <div className="tipo-ticket" data-precio={tipo.precio ?? 0}>
                            <h4 className="tipo-ticket">
                              {tipo.nombre}{" "}
                              <span className="precio-entrada">- {textoPrecio(tipo.precio)}</span>
                            </h4>
                          </div>
                          <div className="cantidad-ticket">
                            <span>Cantidad:</span>
                            <div className="contador">
                              <button
                                className="menos"
                                onClick={() => cambiarCantidad(evento.id, tipo.nombre, -1)}
                              >
                                -
                              </button>
                              <span className="valor">{tipo.cantidad}</span>
                              <button
                                className="mas"
                                onClick={() => cambiarCantidad(evento.id, tipo.nombre, 1)}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="box-event" key={evento.id}>
                    <div className="informacion-event">
                      <h4 className="description-event">Este evento ya no está disponible.</h4>
                      <button type="button" className="boton-siguiente" onClick={() => quitarEvento(evento.id)}>
                        Quitar del carrito
                      </button>
                    </div>
                  </div>
                )
              )}

              {/* Resumen y Botón Siguiente (solo si hay entradas válidas) */}
              {resumenCompra.cantidadTotal > 0 && (
                <>
                  <div className="resumen-factura" id="resumenFactura">
                    <h3>Resumen de compra</h3>
                    <div id="detalleFacturaEventos">
                      {resumenCompra.detalleEventos.map((evento) => (
                        <div className="evento-factura" key={evento.id}>
                          <p className="nombre-evento">
                            <strong>{evento.nombre}</strong>
                          </p>
                          {evento.entradas.map((e) => (
                            <React.Fragment key={e.id}>
                              <p className="tipo-entrada">Tipo: {e.tipo}</p>
                              <p className="cantidad-entrada">Cantidad: {e.cantidad}</p>
                              <p className="subtotal-entrada">
                                Subtotal: {formatearPrecio(e.subtotal)}
                              </p>
                            </React.Fragment>
                          ))}
                        </div>
                      ))}
                    </div>
                    <p>
                      <strong>Cantidad total:</strong>{" "}
                      <span id="cantidadTotal">{resumenCompra.cantidadTotal}</span>
                    </p>
                    <p>
                      <strong>Total a pagar:</strong>{" "}
                      <span id="totalFactura">{formatearPrecio(resumenCompra.total)}</span>
                    </p>
                  </div>

                  <div className="contenedor-boton-siguiente">
                    <button
                      className="boton-siguiente pagar"
                      onClick={() => goToNextSection("envio")}
                      disabled={!resumenCompra.canProceed}
                    >
                      Siguiente <i className="bi bi-arrow-right"></i>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* --- SECCIÓN 2: ENVÍO --- */}
        <section
          id="envio"
          className={`seccion ${seccionActiva !== "envio" ? "oculto" : ""}`}
        >
          <div className="contenedor-envio">
            <h2 className="titulo-envio">Datos de Envío de Entradas</h2>
            {/* El form ahora llama a goToNextSection en lugar de submit directo */}
            <form
              id="form-envio"
              onSubmit={(e) => {
                e.preventDefault();
                goToNextSection("confirmacion");
              }}
            >
              <div className="campo">
                <label htmlFor="correo-principal">Tu correo electrónico:</label>
                <input
                  type="email"
                  id="correo-principal"
                  name="correo-principal"
                  value={envioData.correoPrincipal}
                  onChange={handleEnvioChange}
                  required
                />
              </div>
              <div id="tarjetas-entradas" className="campo">
                {resumenCompra.entradasParaEnvio.map((entrada) => {
                  const isRegalo = !!envioData.regalos[entrada.id];
                  return (
                    <div
                      className="tarjeta-regalo"
                      id={entrada.id}
                      key={entrada.id}
                    >
                      <p>
                        <strong>{entrada.texto}</strong>
                      </p>
                      <button
                        type="button"
                        className={`boton-regalo ${isRegalo ? "activo" : ""}`}
                        onClick={() => toggleRegalo(entrada.id)}
                      >
                        {/* Usando Bootstrap Icons */}
                        <i
                          className={`bi ${
                            isRegalo ? "bi-x-lg" : "bi-gift-fill"
                          }`}
                        ></i>
                      </button>
                      <div
                        className={`campos-extra ${!isRegalo ? "oculto" : ""}`}
                      >
                        <label>Correo destinatario:</label>
                        <input
                          type="email"
                          name={`correo-${entrada.id}`}
                          value={
                            isRegalo
                              ? envioData.regalos[entrada.id]?.correo ?? ""
                              : ""
                          } // Safely access correo
                          onChange={handleEnvioChange}
                          required={isRegalo} // Solo requerido si es regalo
                        />
                        <label>Mensaje personalizado:</label>
                        <textarea
                          name={`mensaje-${entrada.id}`}
                          rows="2"
                          placeholder="¡Disfrutá el evento!"
                          value={
                            isRegalo
                              ? envioData.regalos[entrada.id]?.mensaje ?? ""
                              : ""
                          } // Safely access mensaje
                          onChange={handleEnvioChange}
                        ></textarea>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Botón es de tipo submit */}
              <button type="submit" className="button-enviar">
                Continuar a Confirmación <i className="bi bi-arrow-right"></i>
              </button>
            </form>
          </div>
        </section>

        {/* --- SECCIÓN 3: CONFIRMACIÓN --- */}
        <section
          id="confirmacion"
          className={`seccion ${seccionActiva !== "confirmacion" ? "oculto" : ""}`}
        >
          <div className="contenedor-confirmacion">
            <h2>Revisión final</h2>
            <div id="resumen-confirmacion">
              {resumenCompra.entradasResumen.length > 0 ? (
                resumenCompra.entradasResumen.map((entrada) => (
                  <div key={entrada.id}>
                    <p>
                      <strong>Evento:</strong> {entrada.evento}
                    </p>
                    <p>
                      <strong>Tipo:</strong> {entrada.tipo}
                    </p>
                    <p>
                      <strong>Cantidad:</strong> {entrada.cantidad}
                    </p>
                    <p>
                      <strong>Subtotal:</strong>{" "}
                      {formatearPrecio(entrada.precio * entrada.cantidad)}
                    </p>
                    <hr />
                  </div>
                ))
              ) : (
                <p>No hay entradas seleccionadas para confirmar.</p>
              )}
              {resumenCompra.entradasResumen.length > 0 && (
                <div className="pago-total">
                  <p>
                    <strong>Total a pagar:</strong> {formatearPrecio(resumenCompra.total)}
                  </p>
                </div>
              )}
            </div>
            {/* Pagos próximamente (Fase 4): sin integración de pago ni claves en el código */}
            <button id="boton-confirmar" className="pagar" disabled>
              Pagos próximamente
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

export default Carrito;
