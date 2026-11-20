import React, { useState, useMemo, useEffect, useContext, useRef } from "react";
import { ModalContext } from "../App";

// En una app real, importarías tus CSS aquí
// import './css/variables-globales.css';
import "../css/Cart/carrito.css";
import { apiFetch } from '../services/api';
// import './css/Header/header.css';
// import './css/Footer/footer.css';

// --- DATOS INICIALES RESTAURADOS ---
// Datos iniciales de los eventos (reemplaza el HTML estático)
const eventosIniciales = [
  {
    id: "evento1",
    nombre: "SANTIAGO MOTORIZADO",
    fecha: "VIERNES 22 DE AGOSTO",
    horario: "HORARIO: 22:05 hs",
    img: "img/img-eventos/Fondo degrade Inicio de sesion Morado. 16.png", // Asegúrate que esta ruta sea correcta
    tipos: [
      { id: "e1-vip", nombre: "VIP", precio: 32000, cantidad: 0 }, // cantidad inicial 0
      { id: "e1-gen", nombre: "General", precio: 22000, cantidad: 0 }, // cantidad inicial 0
    ],
  },
  {
    id: "evento2",
    nombre: "TEATRO SELECTRO",
    fecha: "Viernes 22 de Agosto",
    horario: "Horario: 22:05 hs",
    img: "img/img-eventos/image 24.png", // Asegúrate que esta ruta sea correcta
    tipos: [
      { id: "e2-vip", nombre: "VIP", precio: 15000, cantidad: 0 }, // cantidad inicial 0
      { id: "e2-gen", nombre: "General", precio: 10000, cantidad: 0 }, // cantidad inicial 0
    ],
  },
];
// --- FIN DATOS INICIALES RESTAURADOS ---

// --- Componente Principal del Carrito ---
function Carrito() {
  // Obtiene showModal del contexto
  const { showModal } = useContext(ModalContext);

  // --- ESTADOS ---

  // Estado para la sección activa (reemplaza botones-carrito.js)
  const [seccionActiva, setSeccionActiva] = useState("orden"); // 'orden', 'pago', 'envio', 'confirmacion'

  // Estado para los eventos y cantidades (reemplaza cantidad-ticket.js)
  // Utiliza los datos restaurados como estado inicial
  const [eventos, setEventos] = useState(eventosIniciales);

  // Estado para el formulario de envío y regalos (reemplaza lógica de botones-carrito.js)
  const [envioData, setEnvioData] = useState({
    correoPrincipal: "",
    regalos: {}, // Objeto para { ticketId: { correo: '', mensaje: '' } }
  });

  // --- CÁLCULOS DERIVADOS (reemplaza actualizarTotal() y más) ---
  const resumenCompra = useMemo(() => {
    let total = 0;
    let cantidadTotal = 0;
    let detalleEventos = []; // Para el resumen en <SeccionOrden>
    let entradasParaStorage = []; // Para localStorage y <SeccionConfirmacion>
    let entradasParaEnvio = []; // Para <SeccionEnvio>

    eventos.forEach((evento) => {
      let entradasDelEventoHtml = [];
      evento.tipos.forEach((tipo) => {
        if (tipo.cantidad > 0) {
          const subtotal = tipo.precio * tipo.cantidad;
          total += subtotal;
          cantidadTotal += tipo.cantidad;

          // 1. Para el resumen de la sección "Orden"
          entradasDelEventoHtml.push({
            tipo: tipo.nombre,
            cantidad: tipo.cantidad,
            subtotal,
          });

          // 2. Para el localStorage (formato de cantidad-ticket.js)
          entradasParaStorage.push({
            evento: evento.nombre,
            tipo: tipo.nombre,
            cantidad: tipo.cantidad,
            precio: tipo.precio, // Precio unitario
          });

          // 3. Para la sección "Envío" (1 tarjeta por cada ticket individual)
          for (let i = 0; i < tipo.cantidad; i++) {
            entradasParaEnvio.push({
              id: `${evento.id}-${tipo.id}-${i + 1}`,
              texto: `${evento.nombre} - ${tipo.nombre} (Entrada ${i + 1})`,
            });
          }
        }
      });

      if (entradasDelEventoHtml.length > 0) {
        detalleEventos.push({
          nombre: evento.nombre,
          entradas: entradasDelEventoHtml,
        });
      }
    });

    return {
      total,
      cantidadTotal,
      detalleEventos, // Para el resumen de la Orden
      entradasParaEnvio, // Para la seccion Envio
      resumenStorage: {
        // Para localStorage y seccion Confirmacion
        entradas: entradasParaStorage,
        total,
      },
      // Habilitar botón siguiente si hay algo en el carrito
      canProceed: cantidadTotal > 0,
    };
  }, [eventos]); // Se recalcula solo si 'eventos' cambia

  // --- EFECTO SECUNDARIO (reemplaza el guardado en localStorage) ---
  useEffect(() => {
    // Guarda en localStorage cada vez que el resumen cambia
    localStorage.setItem(
      "resumenCompra",
      JSON.stringify(resumenCompra.resumenStorage)
    );
  }, [resumenCompra]);

  // --- MANEJADORES DE EVENTOS ---

  // Manejador para cambiar la cantidad de tickets
  const handleCantidadChange = (eventoId, tipoId, nuevaCantidad) => {
    const cant = Math.max(0, nuevaCantidad); // No permite negativos
    setEventos((prevEventos) =>
      prevEventos.map((evento) => {
        if (evento.id !== eventoId) return evento;
        return {
          ...evento,
          tipos: evento.tipos.map((tipo) =>
            tipo.id === tipoId ? { ...tipo, cantidad: cant } : tipo
          ),
        };
      })
    );
  };

  // Manejador para los inputs de envío
  const handleEnvioChange = (e) => {
    const { name, value } = e.target;
    if (name === "correo-principal") {
      setEnvioData((prev) => ({ ...prev, correoPrincipal: value }));
    } else {
      // Maneja los inputs dinámicos de regalo
      const [campo, ticketId] = name.split("-"); // ej: "correo-evento1-e1-vip-1"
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

  // Manejador para el botón de regalo (reemplaza lógica de botones-carrito.js)
  const toggleRegalo = (ticketId) => {
    setEnvioData((prev) => {
      const nuevosRegalos = { ...prev.regalos };
      if (nuevosRegalos[ticketId]) {
        // Si ya existe, lo quita
        delete nuevosRegalos[ticketId];
      } else {
        // Si no existe, lo añade
        nuevosRegalos[ticketId] = { correo: "", mensaje: "" };
      }
      return { ...prev, regalos: nuevosRegalos };
    });
  };

  // **MODIFICADO:** Manejador para el botón "Siguiente"
  const goToNextSection = (nextSectionId) => {
    // Validaciones opcionales antes de pasar de sección
    if (seccionActiva === "envio") {
      // Validar correo principal
      if (!envioData.correoPrincipal) {
        showModal(
          "Correo Requerido",
          "Por favor, ingresa tu correo electrónico para recibir las entradas.",
          "warning"
        );
        return;
      }
      // Validar correos de regalo si existen
      for (const ticketId in envioData.regalos) {
        if (!envioData.regalos[ticketId].correo) {
          showModal(
            "Correo de Regalo Requerido",
            `Por favor, ingresa el correo para la entrada ${ticketId
              .split("-")
              .slice(0, 2)
              .join(" ")}.`,
            "warning"
          );
          return;
        }
      }
    }
    setSeccionActiva(nextSectionId);
  };

  // **MODIFICADO:** Manejador para confirmar la compra
  const handleConfirmPurchase = () => {
    console.log("Compra confirmada (simulación)", {
      envioData,
      resumen: resumenCompra.resumenStorage,
    });
    // Reemplaza alert con showModal
    showModal(
      "¡Compra Exitosa!",
      "Tu compra ha sido procesada correctamente. Recibirás las entradas en tu correo electrónico.",
      "success"
    );
    // Aquí podrías redirigir al usuario, limpiar el carrito, etc.
    // Ejemplo: setTimeout(() => navigate('/mis-entradas'), 3000);
    // Limpiar carrito (simulación):
    // setEventos(eventosIniciales.map(e => ({...e, tipos: e.tipos.map(t => ({...t, cantidad: 0}))})));
    // setSeccionActiva('orden'); // Volver a la primera sección
  };

  // --- INICIO: Integración Mercado Pago (SDK + Brick) ---
  const [mpReady, setMpReady] = useState(false);
  const mpRef = useRef(null);
  const bricksBuilderRef = useRef(null);
  const cardControllerRef = useRef(null);

  // Cargar SDK solo una vez
  useEffect(() => {
    if (window.MercadoPago) {
      setMpReady(true);
      return;
    }
    const existing = document.getElementById("mp-sdk");
    if (existing) {
      existing.onload = () => setMpReady(true);
      return;
    }
    const script = document.createElement("script");
    script.id = "mp-sdk";
    script.src = "https://sdk.mercadopago.com/js/v2";
    script.onload = () => setMpReady(true);
    document.body.appendChild(script);
  }, []);

  // Inicializar MP y bricks cuando el SDK esté listo
  useEffect(() => {
    if (!mpReady || mpRef.current) return;
    const PUBLIC_KEY =
      import.meta?.env?.VITE_MP_PUBLIC_KEY ||
      "TEST-9d7b15e5-3a5e-458d-b68c-4bcc9d49a558"; // reemplazar
    try {
      mpRef.current = new window.MercadoPago(PUBLIC_KEY, { locale: "es-AR" });
      bricksBuilderRef.current = mpRef.current.bricks();
    } catch (e) {
      console.error("Error inicializando MercadoPago:", e);
      showModal("Error", "No se pudo inicializar Mercado Pago.", "error");
    }
  }, [mpReady, showModal]);

  // Render del CardPayment Brick al entrar a Pago (siempre tarjeta)
  useEffect(() => {
    const canRender =
      seccionActiva === "pago" &&
      bricksBuilderRef.current &&
      mpReady &&
      resumenCompra.total > 0 &&
      document.getElementById("cardPaymentBrick_container");

    const destroyBrick = async () => {
      try {
        if (cardControllerRef.current?.destroy) {
          await cardControllerRef.current.destroy();
          cardControllerRef.current = null;
        }
      } catch (e) {
        console.warn("No se pudo destruir el Brick:", e);
      }
    };

    if (!canRender) {
      // Si cambio de sección o método, destruir el brick
      destroyBrick();
      return;
    }

    const render = async () => {
      // Asegurar destrucción previa
      await destroyBrick();
      const amount = Number((resumenCompra.total || 0).toFixed(2));
      const payerEmail = envioData.correoPrincipal || "";

      // --- NUEVO: Condicional simple para tema claro/oscuro ---
      const isLight = document.body.classList.contains("claro");
      const theme = isLight ? "flat" : "dark";
      const customVariables = isLight
        ? {
            textPrimaryColor: "var(--fondo-blanco-color)",
            textSecondaryColor: "#666666",
            inputBackgroundColor: "#ffffff",
            formBackgroundColor: "var(--fondo-blanco-contenedor, #fff)",
            baseColor: "#00c853",
            baseColorFirstVariant: "#00a040",
            baseColorSecondVariant: "#00702d",
            errorColor: "#d32f2f",
            successColor: "#00a040",
            outlinePrimaryColor: "#00a040",
            outlineSecondaryColor: "#cccccc",
            buttonTextColor: "#ffffff",
            fontSizeExtraSmall: "0.75rem",
            fontSizeSmall: "0.875rem",
            fontSizeMedium: "1rem",
            fontSizeLarge: "1.125rem",
            fontSizeExtraLarge: "1.25rem",
            fontWeightNormal: "400",
            fontWeightSemiBold: "600",
            formInputsTextTransform: "none",
            inputVerticalPadding: "10px",
            inputHorizontalPadding: "14px",
            inputFocusedBoxShadow: "0 0 0 3px rgba(0,160,64,0.25)",
            inputErrorFocusedBoxShadow: "0 0 0 3px rgba(211,47,47,0.25)",
            inputBorderWidth: "1px",
            inputFocusedBorderWidth: "2px",
            borderRadiusSmall: "6px",
            borderRadiusMedium: "8px",
            borderRadiusLarge: "12px",
            borderRadiusFull: "9999px",
            formPadding: "20px",
          }
        : {
            textPrimaryColor: "var(--color-letra)",
            textSecondaryColor: "#aaaaaa",
            inputBackgroundColor: "var(--color-botones-carrito)",
            formBackgroundColor: "var(--color-contenedor)",
            baseColor: "#00c853",
            baseColorFirstVariant: "#00a040",
            baseColorSecondVariant: "#00702d",
            errorColor: "#ff5252",
            successColor: "#00c853",
            outlinePrimaryColor: "#00c853",
            outlineSecondaryColor: "#555555",
            buttonTextColor: "#ffffff",
            fontSizeExtraSmall: "0.75rem",
            fontSizeSmall: "0.875rem",
            fontSizeMedium: "1rem",
            fontSizeLarge: "1.125rem",
            fontSizeExtraLarge: "1.25rem",
            fontWeightNormal: "400",
            fontWeightSemiBold: "600",
            formInputsTextTransform: "none",
            inputVerticalPadding: "10px",
            inputHorizontalPadding: "14px",
            inputFocusedBoxShadow: "0 0 0 3px rgba(0, 200, 83, 0.35)",
            inputErrorFocusedBoxShadow: "0 0 0 3px rgba(255, 82, 82, 0.35)",
            inputBorderWidth: "1px",
            inputFocusedBorderWidth: "2px",
            borderRadiusSmall: "6px",
            borderRadiusMedium: "8px",
            borderRadiusLarge: "12px",
            borderRadiusFull: "9999px",
            formPadding: "20px",
          };
      // --- FIN NUEVO ---

      const settings = {
        initialization: {
          amount,
          payer: { email: payerEmail },
        },
        customization: {
          visual: {
            style: {
              theme,
              customVariables,
            },
          },
          paymentMethods: { maxInstallments: 1 },
        },
        callbacks: {
          onReady: () => {
            // Brick listo
          },
          onSubmit: (cardFormData) => {
            return new Promise((resolve, reject) => {
              // Ajusta el endpoint de tu backend
              apiFetch("/pagos/process_payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ ...cardFormData, amount }),
              })
                .then(async (response) => {
                  if (response.ok) {
                    showModal(
                      "Pago iniciado",
                      "Procesando pago con Mercado Pago.",
                      "info"
                    );
                    // No retroceder a 'envio'. Mantener en 'pago' (último paso).
                    setSeccionActiva("pago");
                    resolve();
                  } else {
                    const msg = await response.text();
                    showModal(
                      "Error de pago",
                      msg || "No se pudo procesar el pago.",
                      "error"
                    );
                    reject();
                  }
                })
                .catch((error) => {
                  console.error(error);
                  showModal(
                    "Error",
                    "No se pudo conectar con el servidor de pago.",
                    "error"
                  );
                  reject();
                });
            });
          },
          onError: (error) => {
            console.error("Brick error:", error);
            showModal(
              "Error",
              "Ocurrió un error en el formulario de pago.",
              "error"
            );
          },
        },
      };

      try {
        cardControllerRef.current = await bricksBuilderRef.current.create(
          "cardPayment",
          "cardPaymentBrick_container",
          settings
        );
      } catch (e) {
        console.error("Error al renderizar Brick:", e);
        showModal(
          "Error",
          "No se pudo mostrar el formulario de pago.",
          "error"
        );
      }
    };

    render();

    // Cleanup al desmontar/cambiar dependencias
    return () => {
      destroyBrick();
    };
  }, [
    seccionActiva,
    mpReady,
    resumenCompra.total,
    envioData.correoPrincipal,
    showModal,
  ]);
  // --- FIN: Integración Mercado Pago ---

  // --- RENDERIZADO ---
  const secciones = [
    { id: "orden", texto: "Orden" },
    { id: "envio", texto: "Envío" },
    { id: "confirmacion", texto: "Confirmación" },
    { id: "pago", texto: "Pago" }, // Pago al final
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
                // **MODIFICADO:** Deshabilitar botones futuros si no se puede proceder
                disabled={
                  (sec.id === "pago" && !resumenCompra.canProceed) ||
                  (sec.id === "envio" && !resumenCompra.canProceed) || // Asumiendo que se requiere pago antes de envío
                  (sec.id === "confirmacion" && !resumenCompra.canProceed) // Asumiendo que se requiere envío antes de confirmación
                }
                onClick={() => setSeccionActiva(sec.id)}
              >
                <span className="contenido-button">{sec.texto}</span>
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

              {/* Mensaje si el carrito está vacío */}
              {/* **MODIFICADO:** Mostrar mensaje solo si NO HAY NINGÚN EVENTO (incluso con cantidad 0) */}
              {eventos.length === 0 && (
                <div className="carrito-vacio-mensaje">
                  <i className="bi bi-cart-x"></i>{" "}
                  {/* Ícono de carrito vacío */}
                  Tu carrito está vacío.
                </div>
              )}

              {/* Lista de eventos (siempre se renderiza si hay eventos iniciales) */}
              {eventos.map((evento) => (
                <div className="box-event" key={evento.id}>
                  <div className="tarjeta-evento">
                    <img
                      src={evento.img}
                      alt={evento.nombre}
                      className="img-event"
                    />
                    <div className="informacion-event">
                      <h2 className="description-event name-event">
                        {evento.nombre}
                      </h2>
                      <h4 className="description-event">{evento.fecha}</h4>
                      <h4 className="description-event">{evento.horario}</h4>
                    </div>
                  </div>
                  <div className="seleccion-tickets">
                    {evento.tipos.map((tipo) => (
                      <div className="opciones-tickets" key={tipo.id}>
                        <div className="tipo-ticket" data-precio={tipo.precio}>
                          <h4 className="tipo-ticket">
                            {tipo.nombre}{" "}
                            <span className="precio-entrada">
                              -{" "}
                              {tipo.precio.toLocaleString("es-AR", {
                                style: "currency",
                                currency: "ARS",
                              })}
                            </span>
                          </h4>
                        </div>
                        <div className="cantidad-ticket">
                          <span>Cantidad:</span>
                          <div className="contador">
                            <button
                              className="menos"
                              onClick={() =>
                                handleCantidadChange(
                                  evento.id,
                                  tipo.id,
                                  tipo.cantidad - 1
                                )
                              }
                            >
                              -
                            </button>
                            <span className="valor">{tipo.cantidad}</span>
                            <button
                              className="mas"
                              onClick={() =>
                                handleCantidadChange(
                                  evento.id,
                                  tipo.id,
                                  tipo.cantidad + 1
                                )
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Mensaje si hay eventos pero ninguno seleccionado */}
              {eventos.length > 0 && resumenCompra.cantidadTotal === 0 && (
                <div
                  className="carrito-vacio-mensaje"
                  style={{ paddingTop: "20px", fontSize: "1em", color: "#aaa" }}
                >
                  Selecciona la cantidad de entradas que deseas comprar.
                </div>
              )}

              {/* Resumen y Botón Siguiente (solo si hay items seleccionados) */}
              {resumenCompra.cantidadTotal > 0 && (
                <>
                  <div className="resumen-factura" id="resumenFactura">
                    <h3>Resumen de compra</h3>
                    <div id="detalleFacturaEventos">
                      {resumenCompra.detalleEventos.map((evento) => (
                        <div className="evento-factura" key={evento.nombre}>
                          <p className="nombre-evento">
                            <strong>{evento.nombre}</strong>
                          </p>
                          {evento.entradas.map((e) => (
                            <React.Fragment key={e.tipo}>
                              <p className="tipo-entrada">Tipo: {e.tipo}</p>
                              <p className="cantidad-entrada">
                                Cantidad: {e.cantidad}
                              </p>
                              <p className="subtotal-entrada">
                                Subtotal:{" "}
                                {e.subtotal.toLocaleString("es-AR", {
                                  style: "currency",
                                  currency: "ARS",
                                })}
                              </p>
                            </React.Fragment>
                          ))}
                        </div>
                      ))}
                    </div>
                    <p>
                      <strong>Cantidad total:</strong>{" "}
                      <span id="cantidadTotal">
                        {resumenCompra.cantidadTotal}
                      </span>
                    </p>
                    <p>
                      <strong>Total a pagar:</strong>{" "}
                      <span id="totalFactura">
                        {resumenCompra.total.toLocaleString("es-AR", {
                          style: "currency",
                          currency: "ARS",
                        })}
                      </span>
                    </p>
                  </div>

                  {/* Botón Siguiente */}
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
          className={`seccion ${
            seccionActiva !== "confirmacion" ? "oculto" : ""
          }`}
        >
          <div className="contenedor-confirmacion">
            <h2>Revisión final</h2>
            <div id="resumen-confirmacion">
              {resumenCompra.resumenStorage.entradas.length > 0 ? (
                resumenCompra.resumenStorage.entradas.map((entrada, index) => (
                  <div key={`${entrada.evento}-${entrada.tipo}-${index}`}>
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
                      {(entrada.precio * entrada.cantidad).toLocaleString(
                        "es-AR",
                        { style: "currency", currency: "ARS" }
                      )}
                    </p>
                    <hr />
                  </div>
                ))
              ) : (
                // Mensaje si no hay nada en el resumen (aunque no debería pasar si llegó hasta aquí)
                <p>No hay entradas seleccionadas para confirmar.</p>
              )}
              {/* Mostrar total solo si hay entradas */}
              {resumenCompra.resumenStorage.entradas.length > 0 && (
                <div className="pago-total">
                  <p>
                    <strong>Total a pagar:</strong>{" "}
                    {resumenCompra.total.toLocaleString("es-AR", {
                      style: "currency",
                      currency: "ARS",
                    })}
                  </p>
                </div>
              )}
            </div>
            {/* Acción: ahora pasa a Pago (último paso) */}
            <button
              id="boton-confirmar"
              className="pagar"
              onClick={() => setSeccionActiva("pago")}
              disabled={resumenCompra.resumenStorage.entradas.length === 0}
            >
              Ir a Pago <i className="bi bi-arrow-right"></i>
            </button>
          </div>
        </section>

        {/* --- SECCIÓN 4: PAGO (MOVIDA AL FINAL) --- */}
        <section
          id="pago"
          className={`seccion ${seccionActiva !== "pago" ? "oculto" : ""}`}
        >
          <div className="contenedor-pago">
            <h2 className="titulo-pago">Pago</h2>

            <div className="formulario-tarjeta">
              <div id="cardPaymentBrick_container"></div>
              {!mpReady && <p>Cargando formulario de pago...</p>}
            </div>

            {/* Se quita el botón Siguiente aquí; el Brick maneja el envío */}
          </div>
        </section>
      </div>
      {/* <footer id="footer"></footer> */}{" "}
      {/* Asumiendo que el Footer está en App.jsx */}
    </>
  );
}

export default Carrito;
