import React from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid'; // Plugin for month view
import timeGridPlugin from '@fullcalendar/timegrid'; // Plugin for week/day views
import listPlugin from '@fullcalendar/list';       // Plugin for list/agenda view
import momentPlugin from '@fullcalendar/moment';   // Plugin for Moment.js integration
import esLocale from '@fullcalendar/core/locales/es'; // Spanish locale

// Import your global CSS and a new CSS file for FullCalendar overrides
import '../css/variables-globales.css';
import '../css/ProfileUser/calendario.css'; // <-- NEW CSS FILE

// --- SAMPLE EVENT DATA ---
// Same data as before, FullCalendar understands 'title', 'start', 'end', 'allDay'
const eventosGuardados = [
  { id: '1', title: 'SANTIAGO MOTORIZADO', start: new Date(2025, 7, 22, 22, 5, 0), end: new Date(2025, 7, 23, 1, 0, 0), allDay: false, color: '#e67e22' },
  { id: '2', title: 'TEATRO SELECTRO', start: new Date(2025, 9, 15, 21, 0, 0), end: new Date(2025, 9, 15, 23, 30, 0), allDay: false, color: '#3498db' },
  { id: '3', title: 'Festival de Electrónica', start: new Date(2025, 10, 5), end: new Date(2025, 10, 5), allDay: true, color: '#9b59b6' },
  { id: '4', title: 'Reunión Importante', start: new Date(2025, 9, 23, 14, 0, 0), end: new Date(2025, 9, 23, 15, 0, 0), allDay: false, color: '#e74c3c' },
];
// --- END SAMPLE DATA ---


// --- CALENDAR COMPONENT ---
function CalendarioFull() {
  return (
    <div className="contenedor-principal-fondo">
      <div className="contenido-principal" style={{ padding: '0' }}>
        <div className="calendario-container-full"> {/* Use a distinct class */}
          <FullCalendar
            // --- Plugins ---
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, momentPlugin]}
            
            // --- Basic Setup ---
            initialView="dayGridMonth" // Start with month view
            events={eventosGuardados}    // Your event data
            
            // --- Toolbar ---
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek' // View buttons
            }}
            
            // --- Localization ---
            locale={esLocale} // Apply Spanish locale
            buttonText={{ // Customize button text (optional, locale usually handles it)
                today:    'Hoy',
                month:    'Mes',
                week:     'Semana',
                day:      'Día',
                list:     'Agenda'
            }}
            
            // --- Appearance & Behavior ---
            height="auto" // Adjust height based on content, or set fixed like '85vh'
            eventColor="#00c853" // Default event color (can be overridden per event)
            
            // --- Moment.js Integration ---
            // Uses moment for date formatting if momentPlugin is included
            
            // --- Optional: Event Click ---
            // eventClick={(info) => {
            //   alert('Evento: ' + info.event.title);
            //   console.log('Event Info:', info);
            // }}
          />
        </div>
      </div>
    </div>
  );
}

export default CalendarioFull;