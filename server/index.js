import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST']
}));

// Basic Health Check endpoint
app.get('/health', (req, res) => {
  res.status(200).send({ status: 'healthy', timestamp: new Date() });
});

app.get('/', (req, res) => {
  res.send('SyncSketch collaborative socket server is running.');
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const USER_COLORS = [
  '#f87171', // Red
  '#fb923c', // Orange
  '#facc15', // Yellow
  '#4ade80', // Green
  '#2dd4bf', // Teal
  '#60a5fa', // Blue
  '#818cf8', // Indigo
  '#c084fc', // Purple
  '#f472b6', // Pink
];

// Room state storage
// Map<roomId, { shapes: Array, users: Map<socketId, user>, chatHistory: Array, cursors: Map<socketId, {x, y}> }>
const rooms = new Map();

io.on('connection', (socket) => {
  let currentRoomId = null;
  let currentUser = null;

  socket.on('join_room', ({ roomId, userName }) => {
    const cleanRoomId = roomId.trim().toUpperCase();
    currentRoomId = cleanRoomId;

    // Initialize room if not exists
    if (!rooms.has(cleanRoomId)) {
      rooms.set(cleanRoomId, {
        shapes: [],
        users: new Map(),
        chatHistory: [],
        cursors: new Map()
      });
    }

    const room = rooms.get(cleanRoomId);

    // Check if user already exists (avoid duplicates on reconnect)
    let userColor;
    if (room.users.has(socket.id)) {
      userColor = room.users.get(socket.id).color;
    } else {
      // Pick color based on current user index
      userColor = USER_COLORS[room.users.size % USER_COLORS.length];
    }

    currentUser = {
      id: socket.id,
      name: userName,
      color: userColor
    };

    room.users.set(socket.id, currentUser);
    socket.join(cleanRoomId);

    // Sync room history and user list back to client
    socket.emit('room_sync', {
      shapes: room.shapes,
      users: Array.from(room.users.values()),
      chatHistory: room.chatHistory
    });

    // Notify others in room
    socket.to(cleanRoomId).emit('user_joined', { user: currentUser });
  });

  // Client finished drawing a shape
  socket.on('shape_completed', (shape) => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    
    // Replace if exists (drag/modify), else append
    const existingIndex = room.shapes.findIndex(s => s.id === shape.id);
    if (existingIndex > -1) {
      room.shapes[existingIndex] = shape;
    } else {
      room.shapes.push(shape);
    }

    socket.to(currentRoomId).emit('shape_completed_broadcast', shape);
  });

  // Client is actively drawing (freehand preview points)
  socket.on('stroke_update', (data) => {
    if (!currentRoomId || !currentUser) return;
    socket.to(currentRoomId).emit('stroke_update_broadcast', {
      userId: socket.id,
      userName: currentUser.name,
      points: data.points,
      color: data.color,
      size: data.size,
      opacity: data.opacity
    });
  });

  // Client cursor movement updates
  socket.on('cursor_move', (coords) => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    room.cursors.set(socket.id, coords);
  });

  // Chat message delivery
  socket.on('chat_message', ({ text }) => {
    if (!currentRoomId || !currentUser || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);

    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const message = {
      id: Math.random().toString(36).substring(2, 9),
      userId: socket.id,
      userName: currentUser.name,
      userColor: currentUser.color,
      text: text,
      timestamp: timestamp
    };

    room.chatHistory.push(message);
    if (room.chatHistory.length > 150) {
      room.chatHistory.shift(); // Bound memory capacity
    }

    io.to(currentRoomId).emit('chat_message_broadcast', message);
  });

  // Chat typing indicator toggles
  socket.on('typing_status', ({ isTyping }) => {
    if (!currentRoomId) return;
    socket.to(currentRoomId).emit('typing_status_broadcast', {
      userId: socket.id,
      isTyping
    });
  });

  // Canvas synchronizations (undo/redo actions override shape stack)
  socket.on('canvas_sync', (syncedShapes) => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    room.shapes = syncedShapes;
    socket.to(currentRoomId).emit('canvas_sync_broadcast', syncedShapes);
  });

  // Clean Board commands
  socket.on('canvas_clear', () => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);
    room.shapes = [];
    io.to(currentRoomId).emit('canvas_clear_broadcast');
  });

  // Handle client disconnection
  socket.on('disconnect', () => {
    if (!currentRoomId || !rooms.has(currentRoomId)) return;
    const room = rooms.get(currentRoomId);

    room.users.delete(socket.id);
    room.cursors.delete(socket.id);

    if (currentUser) {
      socket.to(currentRoomId).emit('user_left', {
        userId: socket.id,
        userName: currentUser.name
      });
    }

    // Clean up empty room to release memory allocations
    if (room.users.size === 0) {
      rooms.delete(currentRoomId);
    }
  });
});

// Periodic Cursor updates broadcasting (45ms interval batching to prevent socket congestions)
setInterval(() => {
  rooms.forEach((room, roomId) => {
    if (room.cursors.size > 0) {
      const cursorList = Object.fromEntries(room.cursors.entries());
      io.to(roomId).emit('cursors_update_broadcast', cursorList);
    }
  });
}, 45);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`SyncSketch Socket Server initialized on Port ${PORT}`);
});
