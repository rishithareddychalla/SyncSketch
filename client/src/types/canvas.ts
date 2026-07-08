export type Tool =
  | 'select'
  | 'pen'
  | 'brush'
  | 'marker'
  | 'highlighter'
  | 'eraser'
  | 'rectangle'
  | 'circle'
  | 'line'
  | 'arrow'
  | 'text';

export interface Point {
  x: number;
  y: number;
  pressure?: number;
}

export interface BaseShape {
  id: string;
  type: Tool;
  color: string;
  size: number;
  opacity: number;
  userId: string;
  userName: string;
  userColor: string;
}

export interface FreehandShape extends BaseShape {
  type: 'pen' | 'brush' | 'marker' | 'highlighter';
  points: Point[];
}

export interface GeometryShape extends BaseShape {
  type: 'rectangle' | 'circle' | 'line' | 'arrow';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  fillColor?: string;
}

export interface TextShape extends BaseShape {
  type: 'text';
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

export type Shape = FreehandShape | GeometryShape | TextShape;

export interface User {
  id: string;
  name: string;
  color: string;
  cursor?: { x: number; y: number };
  isTyping?: boolean;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  userColor: string;
  text: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning';
}
