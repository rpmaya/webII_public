// src/handlers/chat.handler.js
// Manejador de eventos de chat

import { z } from 'zod';
import { validated } from '../utils/validated.js';

const textSchema = z.string().trim().min(1).max(500);

const sendSchema = z.object({ text: textSchema });
const typingSchema = z.object({ isTyping: z.boolean() });
const privateSchema = z.object({ toSocketId: z.string().min(1), text: textSchema });

export const registerChatHandlers = (io, socket) => {
  // Enviar mensaje al chat general
  const sendMessage = (data, reply) => {
    const message = {
      id: Date.now(),
      user: socket.user?.username || 'Anónimo',
      text: data.text,
      timestamp: new Date().toISOString()
    };

    // Emitir a todos excepto al emisor
    socket.broadcast.emit('chat:message', message);

    // Acknowledgement al emisor
    reply({ success: true, messageId: message.id });
  };

  // Notificar que está escribiendo
  const typing = (data) => {
    socket.broadcast.emit('chat:typing', {
      user: socket.user?.username || 'Alguien',
      isTyping: data.isTyping
    });
  };

  // Mensaje privado
  const privateMessage = (data, reply) => {
    const { toSocketId, text } = data;

    const message = {
      id: Date.now(),
      from: socket.user?.username || 'Anónimo',
      text,
      timestamp: new Date().toISOString()
    };

    // Emitir solo al destinatario, si sigue conectado
    const delivered = socket.nsp.sockets.has(toSocketId);
    socket.to(toSocketId).emit('chat:private', message);

    reply({ success: true, delivered });
  };

  // Registrar eventos
  socket.on('chat:send', validated(sendSchema, sendMessage));
  socket.on('chat:typing', validated(typingSchema, typing));
  socket.on('chat:private', validated(privateSchema, privateMessage));
};
