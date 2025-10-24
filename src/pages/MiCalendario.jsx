import React, { useState } from 'react';
import '../css/ProfileUser/MiCalendario.css'; // Importamos el único archivo CSS
import { Link } from 'react-router-dom';
// --- Datos de EJEMPLO ---
const eventosDeEjemplo = {
    // Octubre 2025 (Mes actual)
    '2025-10-24': [
        { id: 100, hora: '20:00', titulo: 'Evento de Viernes', lugar: 'Club Central' },
    ],
    '2025-10-26': [
        { id: 1, hora: '21:00', titulo: 'Fiesta Bresh', lugar: 'Estadio Obras' },
        { id: 2, hora: '23:30', titulo: 'Techno Night', lugar: 'Crobar' },
    ],
    '2025-10-28': [
        { id: 3, hora: '22:00', titulo: 'Noche de Cachengue', lugar: 'Club Severino' },
    ],
    // Noviembre 2025
    '2025-11-01': [
        { id: 4, hora: '23:59', titulo: 'Halloween Party', lugar: 'Palacio Alsina' },
    ],
    '2025-11-15': [
        { id: 5, hora: '19:00', titulo: 'Concierto Acústico', lugar: 'Vorterix' },
    ],
};
// --- Fin de Datos de EJEMPLO ---


function MiCalendario() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const today = new Date();

    // --- LÓGICA DEL MINI-CALENDARIO (GRID) ---
    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };
    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };
    const getGridCalendarDays = () => {
        const days = [];
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
        const lastDayOfPrevMonth = new Date(year, month, 0).getDate();
        for (let i = firstDayOfMonth; i > 0; i--) {
            days.push({ number: lastDayOfPrevMonth - i + 1, class: 'inactive' });
        }
        for (let i = 1; i <= daysInCurrentMonth; i++) {
            let className = 'active'; // Default class for days in current month
            const fechaActual = new Date(year, month, i);
            if (fechaActual.toDateString() === today.toDateString()) {
                className += ' today'; // Add 'today' class if it's the current date
            }
            const claveFecha = fechaActual.toISOString().split('T')[0];
            if (eventosDeEjemplo[claveFecha] && eventosDeEjemplo[claveFecha].length > 0) {
                className += ' has-event'; // Add 'has-event' class if there are events
            }
            days.push({ number: i, class: className }); // Use the determined className
        }
        const totalCells = 42;
        const remainingCells = totalCells - (days.length);
        for (let i = 1; i <= remainingCells; i++) {
            days.push({ number: i, class: 'inactive' });
        }
        return days;
    };


    // --- LÓGICA DE LA LISTA DE EVENTOS (FILTRADA) ---
    const getListEventDays = () => {
        const dias = [];
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const formateadorFecha = new Intl.DateTimeFormat('es-ES', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
        });
        const diasEnElMes = new Date(year, month + 1, 0).getDate();
        for (let i = 1; i <= diasEnElMes; i++) {
            const fechaActual = new Date(year, month, i);
            const claveFecha = fechaActual.toISOString().split('T')[0];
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
    };

    // --- Preparar datos para renderizar ---
    const gridDays = getGridCalendarDays();
    const listDays = getListEventDays();
    const weekdays = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
    const monthYearTitle = new Intl.DateTimeFormat('es-ES', {
        month: 'long',
        year: 'numeric'
    }).format(currentDate);


    // --- RENDERIZADO ---
    return (
        <div className="vista-calendario-container">

            {/* ================================================== */}
            {/* === CAMBIO AQUÍ: El Grid ahora está primero === */}
            {/* COLUMNA IZQUIERDA: MINI CALENDARIO          */}
            {/* ================================================== */}
            <div className="columna-calendario-grid">
                <div className="grid-calendario-container">
                    <div className="grid-calendario-header">
                        <button onClick={prevMonth} className="nav-btn">
                            {/* Corrected: className instead of class */}
                            <i className="bi bi-arrow-left-square"></i>
                        </button>
                        <h2 className="grid-calendario-title">{monthYearTitle}</h2>
                        <button onClick={nextMonth} className="nav-btn">
                             {/* Corrected: className instead of class */}
                            <i className="bi bi-arrow-right-square"></i>
                        </button>
                    </div>
                    <div className="grid-calendario-weekdays">
                        {weekdays.map((day, i) => (
                            <div key={i} className="weekday">{day}</div>
                        ))}
                    </div>
                    <div className="grid-calendario-grid">
                        {gridDays.map((day, index) => (
                            // Use day.class which already includes 'active', 'inactive', 'today', 'has-event'
                            <div key={index} className={`grid-calendario-day ${day.class}`}>
                                {day.number}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ================================================== */}
            {/* === CAMBIO AQUÍ: La Lista ahora está segunda === */}
            {/* COLUMNA DERECHA: LISTA DE EVENTOS           */}
            {/* ================================================== */}
            <div className="columna-eventos-lista">
                <div className="calendario-lista-container">
                    <div className="calendario-lista-header">
                        <h2 style={{ textTransform: 'capitalize' }}>{monthYearTitle}</h2>
                    </div>

                    <div className="calendario-lista-body">
                        {listDays.length > 0 ? (
                            listDays.map((dia) => (
                                <div
                                    key={dia.id}
                                    className={`dia-item ${dia.esHoy ? 'hoy' : ''}`}
                                >
                                    <div className="dia-header">
                                        <span className="dia-fecha">{dia.fechaFormateada}</span>
                                        {dia.esHoy && <span className="tag-hoy">HOY</span>}
                                    </div>

                                    <div className="eventos-lista">
                                        {dia.eventos.map((evento) => (
                                            <div key={evento.id} className="evento-card">
                                                <div className="evento-hora">{evento.hora}</div>
                                                <div className="evento-info">
                                                    <span className="evento-titulo">{evento.titulo}</span>
                                                    <span className="evento-lugar">{evento.lugar}</span>
                                                </div>
                                                <div className="evento-accion">
                                                    <button className="btn-comprar">Ver</button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="evento-vacio-mes">
                                <span>No hay eventos programados para {monthYearTitle}.</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

        </div>
    );
}

export default MiCalendario;
