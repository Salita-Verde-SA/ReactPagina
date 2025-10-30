import React, { useState, useRef, useEffect } from 'react';
import '../css/components/Chatbot.css'; // Importa los estilos CSS

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: '¡Hola! 👋 ¿En qué puedo ayudarte hoy?', sender: 'bot' }
  ]);
  const [inputValue, setInputValue] = useState('');
  
  // --- AÑADIDO ---
  // Estado para guardar el ID de sesión único para la memoria del chat
  const [sessionId, setSessionId] = useState(null);
  // --- FIN AÑADIDO ---

  const chatWindowRef = useRef(null);
  const messagesEndRef = useRef(null); // Ref for scrolling

  // Toggle chat window visibility
  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  // Scroll to bottom when messages update or chat opens
  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // --- AÑADIDO ---
  // Genera un ID de sesión único (UUID) cuando el componente se carga
  useEffect(() => {
    setSessionId(crypto.randomUUID());
  }, []); // El array vacío asegura que solo se ejecute una vez
  // --- FIN AÑADIDO ---

  // Handle input change
  const handleInputChange = (e) => {
    setInputValue(e.target.value);
  };

  // --- BLOQUE MODIFICADO ---
  // Handle message sending (conectado a n8n)
  const handleSendMessage = (e) => {
    e.preventDefault(); // Prevent form submission
    const userMessage = inputValue.trim();
    if (!userMessage) return; // Don't send empty messages

    // Add user message to state
    setMessages(prevMessages => [
      ...prevMessages,
      { id: Date.now(), text: userMessage, sender: 'user' }
    ]);
    setInputValue(''); // Clear input

    // Muestra un mensaje de "Procesando" primero
    setMessages(prevMessages => [
      ...prevMessages,
      { id: Date.now() + 1, text: 'Recibido. Procesando tu consulta...', sender: 'bot' }
    ]);

    // URL del Webhook de n8n (La que usas para producción)
    const webhookUrl = 'http://localhost:5678/webhook-test/20a25a84-8d69-439e-b490-fe0912c57f77';

    // Llamada real al webhook de n8n
    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        message: userMessage,  // El mensaje del usuario
        sessionId: sessionId   // El ID de sesión para la memoria
      })
    })
    .then(response => response.json())
    .then(data => {
      // Reemplaza el mensaje "Procesando" con la respuesta real de la IA
      setMessages(prevMessages => {
          // Copia todos los mensajes excepto el último ("Procesando...")
          const updatedMessages = prevMessages.slice(0, -1);
          // Añade la respuesta real del bot
          return [
              ...updatedMessages,
              { id: Date.now() + 2, text: data.reply || 'No pude procesar eso.', sender: 'bot' }
          ];
      });
    })
    .catch(error => {
      console.error("Error connecting to n8n:", error);
      // Reemplaza el mensaje "Procesando" con un mensaje de error
      setMessages(prevMessages => {
          const updatedMessages = prevMessages.slice(0, -1);
          return [
              ...updatedMessages,
              { id: Date.now() + 2, text: 'Lo siento, hubo un problema al conectar.', sender: 'bot' }
          ];
      });
    });
  };
  // --- FIN BLOQUE MODIFICADO ---

  // Close chat if clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (chatWindowRef.current && !chatWindowRef.current.contains(event.target)) {
        const toggleButton = document.querySelector('.chatbot-toggle-button');
        if (toggleButton && !toggleButton.contains(event.target)) {
          setIsOpen(false);
        }
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="chatbot-container">
      {/* Botón Flotante */}
      <button
        className={`chatbot-toggle-button ${isOpen ? 'open' : ''}`}
        onClick={toggleChat}
        aria-label={isOpen ? 'Cerrar chat' : 'Abrir chat'}
      >
        {/* --- CAMBIO AQUÍ: Ahora usa una imagen y un ícono para cerrar --- */}
        <img
          src="/img/ChatBot.png" // Asegúrate de que esta ruta sea correcta
          alt="Chatbot Icon"
          className={`chatbot-icon ${isOpen ? 'hidden' : ''}`}
        />
        <i className={`bi bi-x-lg close-icon ${isOpen ? 'visible' : ''}`}></i>
      </button>

      {/* Ventana del Chat */}
      {isOpen && (
        <div className="chatbot-window" ref={chatWindowRef}>
          {/* Header */}
          <div className="chatbot-header">
            <img src="/img/ChatBot.png" alt="Rumble Bot" className="chatbot-logo"/>
            <h3>Asistente Rumble</h3>
            <button className="chatbot-close-window" onClick={toggleChat} aria-label="Cerrar chat">
              <i className="bi bi-x-lg"></i>
            </button>
          </div>

          {/* Cuerpo - Mensajes */}
          <div className="chatbot-body">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`chat-message ${message.sender === 'bot' ? 'bot-message' : 'user-message'}`}
              >
                <p>{message.text}</p>
              </div>
            ))}
            {/* Elemento invisible para hacer scroll */}
            <div ref={messagesEndRef} />
          </div>

          {/* Footer - Input */}
          <form className="chatbot-footer" onSubmit={handleSendMessage}>
            <input
              type="text"
              placeholder="Escribe tu mensaje..."
              value={inputValue}
              onChange={handleInputChange}
              aria-label="Mensaje para el chatbot"
            />
            <button type="submit" aria-label="Enviar mensaje">
              <i className="bi bi-send-fill"></i>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default Chatbot;