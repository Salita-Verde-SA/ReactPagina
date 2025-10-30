import React, { useState, useRef, useEffect } from 'react';
import '../css/components/Chatbot.css';

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, text: '¡Hola! 👋 ¿En qué puedo ayudarte hoy?', sender: 'bot' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [sessionId, setSessionId] = useState(null);

  const chatWindowRef = useRef(null);
  const messagesEndRef = useRef(null);

  const toggleChat = () => setIsOpen(!isOpen);

  useEffect(() => {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    setSessionId(crypto.randomUUID());
  }, []);

  const handleInputChange = (e) => setInputValue(e.target.value);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const userMessage = inputValue.trim();
    if (!userMessage) return;

    setMessages(prev => [...prev, { id: Date.now(), text: userMessage, sender: 'user' }]);
    setInputValue('');
    setMessages(prev => [...prev, { id: Date.now() + 1, text: 'Procesando tu consulta...', sender: 'bot' }]);

    // 🔗 URL del Chat Trigger de n8n
    // 🔗 URL del Chat Trigger de n8n
    const chatUrl = 'http://localhost:5678/webhook/27e09aff-72e8-430a-8316-d3bf32c4d6d1/chat';
    try {
      const response = await fetch(chatUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMessage,
          sessionId: sessionId
        })
      });
      console.log(respon)
      const data = await response.json();
      console.log(data)
      setMessages(prev => {
        const updated = prev.slice(0, -1);
        return [...updated, { id: Date.now() + 2, text: data?.reply || 'No pude procesar eso.', sender: 'bot' }];
      });
    } catch (error) {
      console.error('Error conectando con n8n:', error);
      setMessages(prev => {
        const updated = prev.slice(0, -1);
        return [...updated, { id: Date.now() + 2, text: '⚠️ Error al conectar con el servidor.', sender: 'bot' }];
      });
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (chatWindowRef.current && !chatWindowRef.current.contains(event.target)) {
        const toggleButton = document.querySelector('.chatbot-toggle-button');
        if (toggleButton && !toggleButton.contains(event.target)) {
          setIsOpen(false);
        }
      }
    };

    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    else document.removeEventListener('mousedown', handleClickOutside);

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="chatbot-container">
      <button
        className={`chatbot-toggle-button ${isOpen ? 'open' : ''}`}
        onClick={toggleChat}
        aria-label={isOpen ? 'Cerrar chat' : 'Abrir chat'}
      >
        <img
          src="/img/ChatBot.png"
          alt="Chatbot Icon"
          className={`chatbot-icon ${isOpen ? 'hidden' : ''}`}
        />
        <i className={`bi bi-x-lg close-icon ${isOpen ? 'visible' : ''}`}></i>
      </button>

      {isOpen && (
        <div className="chatbot-window" ref={chatWindowRef}>
          <div className="chatbot-header">
            <img src="/img/ChatBot.png" alt="Rumble Bot" className="chatbot-logo" />
            <h3>Asistente Rumble</h3>
            <button className="chatbot-close-window" onClick={toggleChat} aria-label="Cerrar chat">
              <i className="bi bi-x-lg"></i>
            </button>
          </div>

          <div className="chatbot-body">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-message ${msg.sender === 'bot' ? 'bot-message' : 'user-message'}`}>
                <p>{msg.text}</p>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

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
