import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import type { Tool, Shape, User, ChatMessage, Notification } from '../types/canvas';

interface SyncSketchContextType {
  socket: Socket | null;
  roomId: string | null;
  users: User[];
  currentUser: User | null;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  shapes: Shape[];
  setShapes: React.Dispatch<React.SetStateAction<Shape[]>>;
  tool: Tool;
  setTool: (tool: Tool) => void;
  color: string;
  setColor: (color: string) => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  opacity: number;
  setOpacity: (opacity: number) => void;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  pan: { x: number; y: number };
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  chatMessages: ChatMessage[];
  sendChatMessage: (text: string) => void;
  isChatOpen: boolean;
  setIsChatOpen: (isOpen: boolean) => void;
  unreadChatCount: number;
  setUnreadChatCount: (count: number) => void;
  typingUsers: Record<string, boolean>;
  setLocalTypingStatus: (isTyping: boolean) => void;
  notifications: Notification[];
  addNotification: (message: string, type: Notification['type']) => void;
  removeNotification: (id: string) => void;
  createRoom: (username: string) => void;
  joinRoom: (roomId: string, username: string) => void;
  leaveRoom: () => void;
  undo: () => void;
  redo: () => void;
  clearCanvas: () => void;
  canUndo: boolean;
  canRedo: boolean;
  broadcastCursor: (x: number, y: number) => void;
  broadcastActiveStroke: (points: { x: number; y: number }[]) => void;
  broadcastNewShape: (shape: Shape) => void;
  activeDrawingStrokes: Record<string, { points: { x: number; y: number }[]; color: string; size: number; opacity: number; userName: string }>;
}

const SyncSketchContext = createContext<SyncSketchContextType | undefined>(undefined);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const SyncSketchProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Persistence state loaders
  const [username, setUsername] = useState(() => localStorage.getItem('syncsketch_username') || '');
  const [tool, setToolState] = useState<Tool>(() => (localStorage.getItem('syncsketch_tool') as Tool) || 'pen');
  const [color, setColorState] = useState(() => localStorage.getItem('syncsketch_color') || '#ffffff');
  const [brushSize, setBrushSizeState] = useState(() => Number(localStorage.getItem('syncsketch_brushSize')) || 4);
  const [opacity, setOpacityState] = useState(() => Number(localStorage.getItem('syncsketch_opacity')) || 1);

  const [roomId, setRoomId] = useState<string | null>(() => localStorage.getItem('syncsketch_last_room') || null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Chat & Messaging
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({});

  // Refs to avoid stale closures in socket callbacks
  const isChatOpenRef = useRef(isChatOpen);
  isChatOpenRef.current = isChatOpen;
  const socketInitRef = useRef(false);

  // Active remote drawing previews
  const [activeDrawingStrokes, setActiveDrawingStrokes] = useState<Record<string, { points: { x: number; y: number }[]; color: string; size: number; opacity: number; userName: string }>>({});

  // Local Undo/Redo Stacks (only tracks shapes created by current user)
  const [undoStack, setUndoStack] = useState<Shape[][]>([]);
  const [redoStack, setRedoStack] = useState<Shape[][]>([]);

  // Notifications
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const notificationsRef = useRef(notifications);
  notificationsRef.current = notifications;

  const addNotification = useCallback((message: string, type: Notification['type']) => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4500);
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Sync settings helper
  const setTool = (t: Tool) => {
    setToolState(t);
    localStorage.setItem('syncsketch_tool', t);
  };
  const setColor = (c: string) => {
    setColorState(c);
    localStorage.setItem('syncsketch_color', c);
  };
  const setBrushSize = (s: number) => {
    setBrushSizeState(s);
    localStorage.setItem('syncsketch_brushSize', s.toString());
  };
  const setOpacity = (o: number) => {
    setOpacityState(o);
    localStorage.setItem('syncsketch_opacity', o.toString());
  };

  // Helper to maintain undo/redo histories
  useEffect(() => {
    // When shapes are updated externally/internally, keep undo stack synced if empty
    if (undoStack.length === 0 && shapes.length > 0) {
      setUndoStack([shapes]);
    }
  }, [shapes, undoStack.length]);

  const recordHistory = useCallback((newShapes: Shape[]) => {
    setUndoStack((prev) => [...prev, newShapes]);
    setRedoStack([]); // Clear redo stack on new action
  }, []);

  // Room system controls
  const initializeSocketConnection = useCallback((roomToJoin: string, name: string) => {
    // Guard against StrictMode double-initialization
    if (socketInitRef.current) return;
    socketInitRef.current = true;

    if (socket) {
      socket.disconnect();
    }

    setConnectionStatus('connecting');
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket'],
      query: { roomId: roomToJoin, userName: name },
    });

    newSocket.on('connect', () => {
      setConnectionStatus('connected');
      addNotification('Connected to server', 'success');
      newSocket.emit('join_room', { roomId: roomToJoin, userName: name });
    });

    newSocket.on('connect_error', () => {
      setConnectionStatus('disconnected');
      addNotification('Connection failed. Server might be offline.', 'warning');
    });

    newSocket.on('room_sync', (data: { shapes: Shape[]; users: User[]; chatHistory: ChatMessage[] }) => {
      setShapes(data.shapes);
      setUsers(data.users);
      setChatMessages(data.chatHistory || []);
      const user = data.users.find((u) => u.id === newSocket.id);
      if (user) {
        setCurrentUser(user);
      }
      addNotification(`Joined Room: ${roomToJoin}`, 'success');
    });

    newSocket.on('user_joined', (data: { user: User }) => {
      setUsers((prev) => {
        if (prev.some((u) => u.id === data.user.id)) return prev;
        return [...prev, data.user];
      });
      addNotification(`${data.user.name} joined the room`, 'info');
    });

    newSocket.on('user_left', (data: { userId: string; userName: string }) => {
      setUsers((prev) => prev.filter((u) => u.id !== data.userId));
      setActiveDrawingStrokes((prev) => {
        const next = { ...prev };
        delete next[data.userId];
        return next;
      });
      addNotification(`${data.userName} left the room`, 'info');
    });

    newSocket.on('shape_completed_broadcast', (shape: Shape) => {
      setShapes((prev) => {
        const index = prev.findIndex((s) => s.id === shape.id);
        const updated = [...prev];
        if (index > -1) {
          updated[index] = shape;
        } else {
          updated.push(shape);
        }
        // Save to undo stack
        setUndoStack((history) => [...history, updated]);
        return updated;
      });

      // Remove active stroke preview for this user
      setActiveDrawingStrokes((prev) => {
        const next = { ...prev };
        delete next[shape.userId];
        return next;
      });
    });

    newSocket.on('stroke_update_broadcast', (data: { userId: string; userName: string; points: { x: number; y: number }[]; color: string; size: number; opacity: number }) => {
      setActiveDrawingStrokes((prev) => ({
        ...prev,
        [data.userId]: {
          points: data.points,
          color: data.color,
          size: data.size,
          opacity: data.opacity,
          userName: data.userName,
        },
      }));
    });

    newSocket.on('cursors_update_broadcast', (cursorsList: Record<string, { x: number; y: number }>) => {
      setUsers((prev) =>
        prev.map((u) => {
          if (cursorsList[u.id]) {
            return { ...u, cursor: cursorsList[u.id] };
          }
          return u;
        })
      );
    });

    newSocket.on('canvas_clear_broadcast', () => {
      setShapes([]);
      setUndoStack([[]]);
      setRedoStack([]);
      addNotification('Canvas cleared by moderator', 'info');
    });

    newSocket.on('canvas_sync_broadcast', (syncedShapes: Shape[]) => {
      setShapes(syncedShapes);
      setUndoStack((prev) => [...prev, syncedShapes]);
    });

    newSocket.on('chat_message_broadcast', (msg: ChatMessage) => {
      setChatMessages((prev) => {
        // Deduplicate by message ID
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      if (!isChatOpenRef.current) {
        setUnreadChatCount((c) => c + 1);
      }
    });

    newSocket.on('typing_status_broadcast', (data: { userId: string; isTyping: boolean }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [data.userId]: data.isTyping,
      }));
    });

    newSocket.on('disconnect', () => {
      setConnectionStatus('disconnected');
      addNotification('Disconnected from room', 'warning');
    });

    setSocket(newSocket);
  }, [addNotification]);

  const createRoom = (usernameToUse: string) => {
    const generatedId = Math.random().toString(36).substring(2, 8).toUpperCase();
    localStorage.setItem('syncsketch_username', usernameToUse);
    localStorage.setItem('syncsketch_last_room', generatedId);
    setRoomId(generatedId);
    setUsername(usernameToUse);
    socketInitRef.current = false;
    initializeSocketConnection(generatedId, usernameToUse);
  };

  const joinRoom = (roomToJoin: string, usernameToUse: string) => {
    const cleanedRoomId = roomToJoin.trim().toUpperCase();
    localStorage.setItem('syncsketch_username', usernameToUse);
    localStorage.setItem('syncsketch_last_room', cleanedRoomId);
    setRoomId(cleanedRoomId);
    setUsername(usernameToUse);
    socketInitRef.current = false;
    initializeSocketConnection(cleanedRoomId, usernameToUse);
  };

  const leaveRoom = () => {
    if (socket) {
      socket.disconnect();
    }
    socketInitRef.current = false;
    setSocket(null);
    setRoomId(null);
    setShapes([]);
    setUsers([]);
    setChatMessages([]);
    setCurrentUser(null);
    setUndoStack([]);
    setRedoStack([]);
    localStorage.removeItem('syncsketch_last_room');
  };

  // Canvas drawing operations
  const broadcastCursor = useCallback((x: number, y: number) => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('cursor_move', { x, y });
    }
  }, [socket, connectionStatus]);

  const broadcastActiveStroke = useCallback((points: { x: number; y: number }[]) => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('stroke_update', {
        points,
        color,
        size: brushSize,
        opacity,
      });
    }
  }, [socket, connectionStatus, color, brushSize, opacity]);

  const broadcastNewShape = useCallback((shape: Shape) => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('shape_completed', shape);
    }
    // Update local state directly
    setShapes((prev) => {
      const updated = [...prev, shape];
      recordHistory(updated);
      return updated;
    });
  }, [socket, connectionStatus, recordHistory]);

  const undo = () => {
    if (undoStack.length <= 1) return;
    const current = undoStack[undoStack.length - 1];
    const previous = undoStack[undoStack.length - 2];
    
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, current]);
    setShapes(previous);

    if (socket && connectionStatus === 'connected') {
      socket.emit('canvas_sync', previous);
    }
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev, next]);
    setShapes(next);

    if (socket && connectionStatus === 'connected') {
      socket.emit('canvas_sync', next);
    }
  };

  const clearCanvas = () => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('canvas_clear');
    } else {
      setShapes([]);
      setUndoStack([[]]);
      setRedoStack([]);
    }
  };

  const sendChatMessage = (text: string) => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('chat_message', { text });
    }
  };

  const setLocalTypingStatus = (isTyping: boolean) => {
    if (socket && connectionStatus === 'connected') {
      socket.emit('typing_status', { isTyping });
    }
  };

  // Re-join last room if active on mount
  useEffect(() => {
    if (roomId && username && !socket) {
      initializeSocketConnection(roomId, username);
    }
  }, [roomId, username, socket, initializeSocketConnection]);

  // Clean up socket on unmount
  useEffect(() => {
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [socket]);

  return (
    <SyncSketchContext.Provider
      value={{
        socket,
        roomId,
        users,
        currentUser,
        connectionStatus,
        shapes,
        setShapes,
        tool,
        setTool,
        color,
        setColor,
        brushSize,
        setBrushSize,
        opacity,
        setOpacity,
        zoom,
        setZoom,
        pan,
        setPan,
        chatMessages,
        sendChatMessage,
        isChatOpen,
        setIsChatOpen,
        unreadChatCount,
        setUnreadChatCount,
        typingUsers,
        setLocalTypingStatus,
        notifications,
        addNotification,
        removeNotification,
        createRoom,
        joinRoom,
        leaveRoom,
        undo,
        redo,
        clearCanvas,
        canUndo: undoStack.length > 1,
        canRedo: redoStack.length > 0,
        broadcastCursor,
        broadcastActiveStroke,
        broadcastNewShape,
        activeDrawingStrokes,
      }}
    >
      {children}
    </SyncSketchContext.Provider>
  );
};

export const useSyncSketch = () => {
  const context = useContext(SyncSketchContext);
  if (context === undefined) {
    throw new Error('useSyncSketch must be used within a SyncSketchProvider');
  }
  return context;
};
