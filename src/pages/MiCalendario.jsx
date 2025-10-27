import React, { useState } from "react";
import "../css/ProfileUser/MiCalendario.css";
import jsPDF from "jspdf";
import QRCode from "qrcode"; // 1. Importamos la biblioteca de QR

// --- Datos de EJEMPLO ---
const eventosDeEjemplo = {
  // Octubre 2025 (Mes actual)
  "2025-10-24": [
    {
      id: 100,
      hora: "20:00",
      titulo: "Evento de Viernes",
      lugar: "Club Central",
    },
  ],
  "2025-10-26": [
    { id: 1, hora: "21:00", titulo: "Fiesta Bresh", lugar: "Estadio Obras" },
    { id: 2, hora: "23:30", titulo: "Techno Night", lugar: "Crobar" },
  ],
  "2025-10-28": [
    {
      id: 3,
      hora: "22:00",
      titulo: "Noche de Cachengue",
      lugar: "Club Severino",
    },
  ], // Noviembre 2025
  "2025-11-01": [
    {
      id: 4,
      hora: "23:59",
      titulo: "Halloween Party",
      lugar: "Palacio Alsina",
    },
  ],
  "2025-11-15": [
    { id: 5, hora: "19:00", titulo: "Concierto Acústico", lugar: "Vorterix" },
  ],
};
// --- Fin de Datos de EJEMPLO ---

function MiCalendario() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const today = new Date();

  // 2. --- FUNCIÓN DE PDF MEJORADA (AHORA ES ASYNC) ---
  const handleDescargarPDF = async (evento) => {
    try {
      const doc = new jsPDF("p", "mm", "a4");

      // --- A. Generar el QR ---
      // Definimos el texto que contendrá el QR (puede ser un ID, un link, etc.)
      const qrData = `EVENTO_ID: ${evento.id}\nTITULO: ${evento.titulo}\nUSUARIO: User123`;

      // Convertimos esa data en una imagen DataURL
      const qrCodeDataURL = await QRCode.toDataURL(qrData);

      // --- B. Diseño del PDF ---

      // Título
      doc.setFontSize(22);
      doc.setFont(undefined, "bold");
      doc.text("Comprobante de Entrada", 105, 20, { align: "center" });

      // Dibujamos un "cuerpo" de ticket
      doc.setLineWidth(0.5);
      doc.rect(15, 30, 180, 80); // (x, y, ancho, alto)

      // Info del Evento (Izquierda)
      doc.setFontSize(14);
      doc.setFont(undefined, "normal");
      doc.text("Evento:", 25, 45);
      doc.text("Lugar:", 25, 55);
      doc.text("Hora:", 25, 65);
      doc.text("Ticket ID:", 25, 75);

      doc.setFont(undefined, "bold");
      doc.text(evento.titulo, 50, 45);
      doc.text(evento.lugar, 50, 55);
      doc.text(evento.hora, 50, 65);
      doc.text(`TKT-${evento.id}-USR`, 50, 75);

      // QR Code (Derecha)
      // doc.addImage(imagenData, formato, x, y, ancho, alto)
      doc.addImage(qrCodeDataURL, "PNG", 130, 40, 55, 55);

      // Pie de ticket
      doc.setFontSize(10);
      doc.setFont(undefined, "normal");
      doc.text("Presenta este comprobante en la entrada.", 105, 100, {
        align: "center",
      });

      // Guardar el PDF
      doc.save(`Entrada_${evento.titulo.replace(" ", "_")}.pdf`);
    } catch (error) {
      console.error("Error al generar el PDF:", error);
    }
  }; // --- LÓGICA DEL MINI-CALENDARIO (SIN CAMBIOS) ---

  const prevMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    );
  };
  const nextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    );
  };
  const getGridCalendarDays = () => {
    const days = [];
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
    const lastDayOfPrevMonth = new Date(year, month, 0).getDate();
    for (let i = firstDayOfMonth; i > 0; i--) {
      days.push({ number: lastDayOfPrevMonth - i + 1, class: "inactive" });
    }
    for (let i = 1; i <= daysInCurrentMonth; i++) {
      let className = "active";
      const fechaActual = new Date(year, month, i);
      if (fechaActual.toDateString() === today.toDateString()) {
        className += " today";
        
      }
      const claveFecha = fechaActual.toISOString().split("T")[0];
      if (
        eventosDeEjemplo[claveFecha] &&
        eventosDeEjemplo[claveFecha].length > 0
      ) {
        className += " has-event";
      }
      days.push({ number: i, class: className });
    }
    const totalCells = 42;
    const remainingCells = totalCells - days.length;
    for (let i = 1; i <= remainingCells; i++) {
      days.push({ number: i, class: "inactive" });
    }
    return days;
  }; // --- LÓGICA DE LA LISTA DE EVENTOS (SIN CAMBIOS) ---

  const getListEventDays = () => {
    const dias = [];
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const formateadorFecha = new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const diasEnElMes = new Date(year, month + 1, 0).getDate();
    for (let i = 1; i <= diasEnElMes; i++) {
      const fechaActual = new Date(year, month, i);
      const claveFecha = fechaActual.toISOString().split("T")[0];
      const eventosDelDia = eventosDeEjemplo[claveFecha] || [];
      if (eventosDelDia.length > 0) {
        const fechaFormateada = formateadorFecha.format(fechaActual);
        const esHoy = fechaActual.toDateString() === today.toDateString();
        dias.push({
          id: claveFecha,
          fechaFormateada: fechaFormateada,
          esHoy: esHoy,
          eventos: eventosDelDia,
          
        });
      }
    }
    return dias;
  }; // --- Preparar datos para renderizar (SIN CAMBIOS) ---

  const gridDays = getGridCalendarDays();
  const listDays = getListEventDays();
  const weekdays = ["D", "L", "M", "M", "J", "V", "S"];
  const monthYearTitle = new Intl.DateTimeFormat("es-ES", {
    month: "long",
    year: "numeric",
  }).format(currentDate); // --- RENDERIZADO (CON EL BOTÓN ACTUALIZADO) ---

  return (
    <div className="vista-calendario-container">
      {/* COLUMNA IZQUIERDA: MINI CALENDARIO */}{" "}
      <div className="columna-calendario-grid">
        {" "}
        <div className="grid-calendario-container">
          {" "}
          <div className="grid-calendario-header">
            {" "}
            <button onClick={prevMonth} className="nav-btn">
              {" "}
              <i className="bi bi-caret-left-fill"></i>{" "}
            </button>
            {" "}
            <h2 className="grid-calendario-title">{monthYearTitle}</h2>    
                  {" "}
            <button onClick={nextMonth} className="nav-btn">
                           {" "}
              <i className="bi bi-caret-right-fill"></i>{" "}
            </button>
                     {" "}
          </div>
                   {" "}
          <div className="grid-calendario-weekdays">
                       {" "}
            {weekdays.map((day, i) => (
              <div key={i} className="weekday">
                {day}
              </div>
            ))}
                     {" "}
          </div>
                   {" "}
          <div className="grid-calendario-grid">
                       {" "}
            {gridDays.map((day, index) => (
              <div key={index} className={`grid-calendario-day ${day.class}`}>
                                {day.number}         
                   {" "}
              </div>
            ))}
                     {" "}
          </div>
                 {" "}
        </div>
             {" "}
      </div>
            {/* COLUMNA DERECHA: LISTA DE EVENTOS */}   {" "}
      <div className="columna-eventos-lista">
               {" "}
        <div className="calendario-lista-container">
                   {" "}
          <div className="calendario-lista-header">
                   {" "}
            <h2 style={{ textTransform: "capitalize" }}>{monthYearTitle}</h2> 
                   {" "}
          </div>
                   {" "}
          <div className="calendario-lista-body">
                       {" "}
            {listDays.length > 0 ? (
              listDays.map((dia) => (
                <div
                  key={dia.id}
                  className={`dia-item ${dia.esHoy ? "hoy" : ""}`}
                >
                                   {" "}
                  <div className="dia-header">
                                       {" "}
                    <span className="dia-fecha">{dia.fechaFormateada}</span> 
                                     {" "}
                    {dia.esHoy && <span className="tag-hoy">HOY</span>}    
                                {" "}
                  </div>
                                   {" "}
                  <div className="eventos-lista">
                                       {" "}
                    {dia.eventos.map((evento) => (
                      <div key={evento.id} className="evento-card">
                                               {" "}
                        <div className="evento-hora">{evento.hora}</div>   
                                           {" "}
                        <div className="evento-info">
                                                 {" "}
                          <span className="evento-titulo">{evento.titulo}</span>
                                                   {" "}
                          <span className="evento-lugar">{evento.lugar}</span>
                                                {" "}
                        </div>
                                              {" "}
                        <div className="evento-accion">
                          {/* 3. --- CAMBIO PRINCIPAL AQUÍ --- */}
                          {/* Este botón ahora llama a la función de descarga */}
                                                {" "}
                          <button
                            className="btn-comprar"
                            onClick={() => handleDescargarPDF(evento)}
                          >
                            Ver
                          </button>
                                                 {" "}
                        </div>
                                             {" "}
                      </div>
                    ))}
                                     {" "}
                  </div>
                                 {" "}
                </div>
              ))
            ) : (
              <div className="evento-vacio-mes">
                               {" "}
                <span>No hay eventos programados para {monthYearTitle}.</span>
                            {" "}
              </div>
            )}
                    {" "}
          </div>
                {" "}
        </div>
             {" "}
      </div>
         {" "}
    </div>
  );
}

export default MiCalendario;
