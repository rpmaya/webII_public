// src/handlers/room.handler.js
// Manejador de eventos de salas

import { z } from 'zod';
import { validated } from '../utils/validated.js';

const roomIdSchema = z.string().min(1).max(50);

const joinSchema = z.object({ roomId: roomIdSchema, roomName: z.string().max(50).optional() });
const leaveSchema = z.object({ roomId: roomIdSchema });
const messageSchema = z.object({ roomId: roomIdSchema, text: z.string().trim().min(1).max(500) });

// Almacén de salas activas
const rooms = new Map();

export const registerRoomHandlers = (io, socket) => {
  // Unirse a una sala
  const joinRoom = (data, reply) => {
    const { roomId, roomName } = data;
    const username = socket.user?.username || 'Anónimo';

    // Cada socket tiene una sala con su propio id, por la que recibe los mensajes privados:
    // quien entrase en la de otro los leería
    if (socket.nsp.sockets.has(roomId)) {
      return reply({ success: false, message: 'Nombre de sala no válido' });
    }

    // Unirse a la sala
    socket.join(roomId);

    // Actualizar lista de usuarios en la sala
    if (!rooms.has(roomId)) {
      rooms.set(roomId, {
        name: roomName || roomId,
        users: new Set()
      });
    }
    rooms.get(roomId).users.add(socket.id);

    // Notificar a la sala
    socket.to(roomId).emit('room:userJoined', {
      user: username,
      roomId
    });

    // Enviar confirmación
    reply({
      success: true,
      usersCount: rooms.get(roomId).users.size
    });

    console.log(`${username} se unió a la sala ${roomId}`);
  };

  // Salir de una sala
  const leaveRoom = (data, reply) => {
    const { roomId } = data;
    const username = socket.user?.username || 'Anónimo';

    socket.leave(roomId);

    // Actualizar lista
    if (rooms.has(roomId)) {
      rooms.get(roomId).users.delete(socket.id);

      // Eliminar sala si está vacía
      if (rooms.get(roomId).users.size === 0) {
        rooms.delete(roomId);
      }
    }

    // Notificar a la sala
    socket.to(roomId).emit('room:userLeft', {
      user: username,
      roomId
    });

    reply({ success: true });
    console.log(`${username} salió de la sala ${roomId}`);
  };

  // Enviar mensaje a una sala
  const roomMessage = (data, reply) => {
    const { roomId, text } = data;

    // io.to() no comprueba si quien envía está en la sala
    if (!socket.rooms.has(roomId)) {
      return reply({ success: false, message: 'No estás en esa sala' });
    }

    const message = {
      id: Date.now(),
      user: socket.user?.username || 'Anónimo',
      text,
      roomId,
      timestamp: new Date().toISOString()
    };

    // Emitir a todos en la sala (incluido el emisor)
    io.to(roomId).emit('room:message', message);
    reply({ success: true, messageId: message.id });
  };

  // Obtener salas activas
  const getRooms = (callback) => {
    const roomsList = Array.from(rooms.entries()).map(([id, data]) => ({
      id,
      name: data.name,
      usersCount: data.users.size
    }));

    if (typeof callback === 'function') {
      callback(roomsList);
    }
  };

  // Limpiar al desconectar
  const handleDisconnect = () => {
    rooms.forEach((data, roomId) => {
      if (data.users.has(socket.id)) {
        data.users.delete(socket.id);
        socket.to(roomId).emit('room:userLeft', {
          user: socket.user?.username || 'Anónimo',
          roomId
        });

        // Era el último: la sala deja de existir
        if (data.users.size === 0) {
          rooms.delete(roomId);
        }
      }
    });
  };

  // Registrar eventos
  socket.on('room:join', validated(joinSchema, joinRoom));
  socket.on('room:leave', validated(leaveSchema, leaveRoom));
  socket.on('room:message', validated(messageSchema, roomMessage));
  socket.on('room:list', getRooms);
  socket.on('disconnect', handleDisconnect);
};
