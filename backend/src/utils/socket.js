import { Server } from 'socket.io';

let io;
const userSockets = new Map(); // Maps userId -> socketId

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: (origin, callback) => {
        // Allow all origins in development to fix real-time issues
        callback(null, true);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.io] New client connected: ${socket.id}`);

    // Expect the client to emit an authentication event to map their socket to their user ID
    socket.on('authenticate', (userId) => {
      if (userId) {
        userSockets.set(userId.toString(), socket.id);
        console.log(`[Socket.io] User ${userId} authenticated. Socket mapped.`);
      }
    });

    // Optional: allow users to join role-based rooms like 'admin', 'customer_care'
    socket.on('joinRoleRoom', (role) => {
      if (role) {
        const normalizedRole = role.toLowerCase().trim();
        socket.join(`role_${normalizedRole}`);
        console.log(`[Socket.io] ✅ Socket ${socket.id} successfully joined room role_${normalizedRole}`);
      } else {
        console.warn(`[Socket.io] ❌ Socket ${socket.id} failed to join room: No role provided`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
      // Remove from map if exists
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
          break;
        }
      }
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io is not initialized yet!');
  }
  return io;
};

// Emit event to a specific user
export const emitToUser = (userId, eventName, data) => {
  if (!io) return;
  const socketId = userSockets.get(userId.toString());
  if (socketId) {
    console.log(`[Socket.io] Emitting ${eventName} to user ${userId} (Socket: ${socketId})`);
    io.to(socketId).emit(eventName, data);
  } else {
    console.warn(`[Socket.io] Cannot emit ${eventName} to user ${userId}: No active socket found.`);
  }
};

// Emit event to a specific role room
export const emitToRole = (role, eventName, data) => {
  if (!io) return;
  
  // Diagnostic: Check how many clients are in this room
  const room = io.sockets.adapter.rooms.get(`role_${role}`);
  const clientCount = room ? room.size : 0;
  
  console.log(`[Socket.io] Emitting ${eventName} to role: role_${role} (Connected Clients: ${clientCount})`);
  io.to(`role_${role}`).emit(eventName, data);
};

// Emit event globally
export const emitGlobal = (eventName, data) => {
  if (!io) return;
  console.log(`[Socket.io] Emitting ${eventName} globally`);
  io.emit(eventName, data);
};
