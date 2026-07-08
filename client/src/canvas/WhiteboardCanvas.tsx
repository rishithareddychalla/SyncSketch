import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useSyncSketch } from '../context/SyncSketchContext';
import type { Shape, Point } from '../types/canvas';
import { drawFreehand, drawFreehandByType, drawArrowHead, isPointOnShape } from '../utils/geometry';

export const WhiteboardCanvas: React.FC = () => {
  const {
    shapes,
    setShapes,
    tool,
    color,
    brushSize,
    opacity,
    zoom,
    setZoom,
    pan,
    setPan,
    broadcastCursor,
    broadcastActiveStroke,
    broadcastNewShape,
    activeDrawingStrokes,
    connectionStatus,
    socket,
  } = useSyncSketch();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [currentMousePos, setCurrentMousePos] = useState<Point>({ x: 0, y: 0 });
  const [selectedShape, setSelectedShape] = useState<Shape | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(null);
  
  // Text Tool State
  const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);

  // Focus inline text input when it opens
  useEffect(() => {
    if (textInput) {
      setTimeout(() => textInputRef.current?.focus(), 50);
    }
  }, [textInput]);

  // Resize canvas helper
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    // Support retina / high DPI rendering
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
  }, []);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  // Helper to convert screen coordinates to virtual coordinates (accounting for zoom/pan)
  const getVirtualCoordinates = useCallback((clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    return {
      x: (screenX - pan.x) / zoom,
      y: (screenY - pan.y) / zoom,
    };
  }, [pan, zoom]);

  // Handle single shape drawing
  const drawShape = useCallback((ctx: CanvasRenderingContext2D, shape: Shape) => {
    ctx.save();
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = shape.size;
    ctx.globalAlpha = shape.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Composition for highlighters
    if (shape.type === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply';
    }

    switch (shape.type) {
      case 'pen':
      case 'brush':
      case 'marker':
      case 'highlighter':
        drawFreehandByType(ctx, shape.points, shape.type);
        break;
      case 'rectangle': {
        const geom = shape;
        ctx.strokeRect(geom.x1, geom.y1, geom.x2 - geom.x1, geom.y2 - geom.y1);
        break;
      }
      case 'circle': {
        const geom = shape;
        const radius = Math.sqrt(Math.pow(geom.x2 - geom.x1, 2) + Math.pow(geom.y2 - geom.y1, 2));
        ctx.beginPath();
        ctx.arc(geom.x1, geom.y1, radius, 0, 2 * Math.PI);
        ctx.stroke();
        break;
      }
      case 'line': {
        const geom = shape;
        ctx.beginPath();
        ctx.moveTo(geom.x1, geom.y1);
        ctx.lineTo(geom.x2, geom.y2);
        ctx.stroke();
        break;
      }
      case 'arrow': {
        const geom = shape;
        ctx.beginPath();
        ctx.moveTo(geom.x1, geom.y1);
        ctx.lineTo(geom.x2, geom.y2);
        ctx.stroke();
        // Fill arrow head
        ctx.fillStyle = shape.color;
        drawArrowHead(ctx, geom.x1, geom.y1, geom.x2, geom.y2, shape.size * 3 + 8);
        break;
      }
      case 'text': {
        const txt = shape;
        ctx.font = `${txt.fontSize}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillStyle = shape.color;
        ctx.textBaseline = 'bottom';
        ctx.fillText(txt.text, txt.x, txt.y);
        break;
      }
    }
    ctx.restore();
  }, []);

  // Main Canvas Render loop
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    // Apply camera transformation: translate then scale
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // 1. Draw static background grid pattern
    // (Managed by CSS canvas class for clean optimization, but we can also draw custom graphics)

    // 2. Draw all synced shapes
    shapes.forEach((shape) => {
      drawShape(ctx, shape);
    });

    // 3. Draw active remote user drawings (temporary previews)
    Object.values(activeDrawingStrokes).forEach((stroke) => {
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.globalAlpha = stroke.opacity;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawFreehand(ctx, stroke.points);
      ctx.restore();
    });

    // 4. Draw current user active drawing stroke
    if (isDrawing && currentPoints.length > 0 && ['pen', 'brush', 'marker', 'highlighter'].includes(tool)) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.globalAlpha = opacity;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (tool === 'highlighter') {
        ctx.globalCompositeOperation = 'multiply';
      }
      drawFreehandByType(ctx, currentPoints, tool);
      ctx.restore();
    }

    // 5. Draw current user active geometry shape preview
    if (isDrawing && startPoint && ['rectangle', 'circle', 'line', 'arrow'].includes(tool)) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.globalAlpha = opacity;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.fillStyle = color;

      switch (tool) {
        case 'rectangle':
          ctx.strokeRect(startPoint.x, startPoint.y, currentMousePos.x - startPoint.x, currentMousePos.y - startPoint.y);
          break;
        case 'circle': {
          const radius = Math.sqrt(Math.pow(currentMousePos.x - startPoint.x, 2) + Math.pow(currentMousePos.y - startPoint.y, 2));
          ctx.beginPath();
          ctx.arc(startPoint.x, startPoint.y, radius, 0, 2 * Math.PI);
          ctx.stroke();
          break;
        }
        case 'line':
          ctx.beginPath();
          ctx.moveTo(startPoint.x, startPoint.y);
          ctx.lineTo(currentMousePos.x, currentMousePos.y);
          ctx.stroke();
          break;
        case 'arrow':
          ctx.beginPath();
          ctx.moveTo(startPoint.x, startPoint.y);
          ctx.lineTo(currentMousePos.x, currentMousePos.y);
          ctx.stroke();
          drawArrowHead(ctx, startPoint.x, startPoint.y, currentMousePos.x, currentMousePos.y, brushSize * 3 + 8);
          break;
      }
      ctx.restore();
    }

    // 6. Draw selection boundary highlight box
    if (tool === 'select' && selectedShape) {
      ctx.save();
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);

      // Calculate bounding box for selection highlight
      let minX = 0, minY = 0, maxX = 0, maxY = 0;

      if ('points' in selectedShape) {
        const pts = selectedShape.points;
        if (pts.length > 0) {
          minX = Math.min(...pts.map((p) => p.x));
          maxX = Math.max(...pts.map((p) => p.x));
          minY = Math.min(...pts.map((p) => p.y));
          maxY = Math.max(...pts.map((p) => p.y));
        }
      } else if ('x1' in selectedShape) {
        const geom = selectedShape;
        minX = Math.min(geom.x1, geom.x2);
        maxX = Math.max(geom.x1, geom.x2);
        minY = Math.min(geom.y1, geom.y2);
        maxY = Math.max(geom.y1, geom.y2);
      } else if ('x' in selectedShape) {
        const txt = selectedShape;
        const width = txt.text.length * (txt.fontSize * 0.6);
        minX = txt.x;
        maxX = txt.x + width;
        minY = txt.y - txt.fontSize;
        maxY = txt.y;
      }

      ctx.strokeRect(minX - 6, minY - 6, (maxX - minX) + 12, (maxY - minY) + 12);
      
      // Draw drag handle dots
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(minX - 6, minY - 6, 4, 0, 2 * Math.PI);
      ctx.arc(maxX + 6, minY - 6, 4, 0, 2 * Math.PI);
      ctx.arc(minX - 6, maxY + 6, 4, 0, 2 * Math.PI);
      ctx.arc(maxX + 6, maxY + 6, 4, 0, 2 * Math.PI);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }, [shapes, activeDrawingStrokes, isDrawing, currentPoints, tool, startPoint, currentMousePos, color, brushSize, opacity, pan, zoom, selectedShape, drawShape]);

  // Request Animation Frame loop for smooth canvas rendering
  useEffect(() => {
    let animFrameId: number;
    const renderLoop = () => {
      draw();
      animFrameId = requestAnimationFrame(renderLoop);
    };
    renderLoop();
    return () => cancelAnimationFrame(animFrameId);
  }, [draw]);

  // Throttle helper to reduce cursor movement socket traffic
  const lastCursorEmit = useRef(0);
  const handleCursorBroadcast = useCallback((x: number, y: number) => {
    const now = Date.now();
    if (now - lastCursorEmit.current > 40) { // Limit to 25 packets per second
      broadcastCursor(x, y);
      lastCursorEmit.current = now;
    }
  }, [broadcastCursor]);

  // Interaction: Mouse down handler
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    // If text typing is active, finalize it first
    if (textInput) {
      finalizeTextInput();
      return;
    }

    // Spacebar dragging is active, or middle click (wheel click) -> handles viewport pan
    if (e.button === 1 || e.shiftKey) {
      setIsDrawing(false);
      return;
    }

    const pos = getVirtualCoordinates(e.clientX, e.clientY);

    // 1. Selection Tool
    if (tool === 'select') {
      // Find shapes clicked, searching from newest to oldest
      const clickedShape = [...shapes].reverse().find((s) => isPointOnShape(pos.x, pos.y, s));
      
      if (clickedShape) {
        setSelectedShape(clickedShape);
        setDragOffset({
          x: pos.x,
          y: pos.y,
        });
      } else {
        setSelectedShape(null);
        setDragOffset(null);
      }
      return;
    }

    // 2. Eraser Tool
    if (tool === 'eraser') {
      setIsDrawing(true);
      eraseShapesAtPoint(pos.x, pos.y);
      return;
    }

    // 3. Text Tool
    if (tool === 'text') {
      setTextInput({
        x: e.clientX,
        y: e.clientY,
        value: '',
      });
      return;
    }

    // 4. Drawing Tools
    setIsDrawing(true);
    setStartPoint(pos);
    
    if (['pen', 'brush', 'marker', 'highlighter'].includes(tool)) {
      setCurrentPoints([pos]);
      broadcastActiveStroke([pos]);
    } else {
      setCurrentMousePos(pos);
    }
  };

  // Eraser collision logic
  const eraseShapesAtPoint = (x: number, y: number) => {
    const remaining = shapes.filter((shape) => !isPointOnShape(x, y, shape));
    if (remaining.length !== shapes.length) {
      setShapes(remaining);
      // Sync cleared items to room
      if (socket && connectionStatus === 'connected') {
        socket.emit('canvas_sync', remaining);
      }
    }
  };

  // Interaction: Mouse move handler
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getVirtualCoordinates(e.clientX, e.clientY);
    handleCursorBroadcast(pos.x, pos.y);

    // Pan canvas with middle mouse drag or Shift + Left click drag
    if (e.buttons === 4 || (e.buttons === 1 && e.shiftKey)) {
      setPan((prev) => ({
        x: prev.x + e.movementX,
        y: prev.y + e.movementY,
      }));
      return;
    }

    if (!isDrawing && !dragOffset) return;

    // 1. Dragging Selected Shape
    if (tool === 'select' && selectedShape && dragOffset) {
      const dx = pos.x - dragOffset.x;
      const dy = pos.y - dragOffset.y;

      setShapes((prev) =>
        prev.map((shape) => {
          if (shape.id !== selectedShape.id) return shape;

          if ('points' in shape) {
            // Drag freehand path points
            return {
              ...shape,
              points: shape.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
            };
          } else if ('x1' in shape) {
            // Drag geometry shape line vertices
            return {
              ...shape,
              x1: shape.x1 + dx,
              y1: shape.y1 + dy,
              x2: shape.x2 + dx,
              y2: shape.y2 + dy,
            };
          } else if ('x' in shape) {
            // Drag text shape origin
            return {
              ...shape,
              x: shape.x + dx,
              y: shape.y + dy,
            };
          }
          return shape;
        })
      );

      setDragOffset({ x: pos.x, y: pos.y });

      // Sync active dragging shape
      const updatedShape = shapes.find((s) => s.id === selectedShape.id);
      if (updatedShape && socket && connectionStatus === 'connected') {
        socket.emit('shape_completed', updatedShape); // real-time position broadcast
      }
      return;
    }

    // 2. Eraser drag deletion
    if (tool === 'eraser' && isDrawing) {
      eraseShapesAtPoint(pos.x, pos.y);
      return;
    }

    // 3. Drawing strokes/shapes
    if (isDrawing && startPoint) {
      if (['pen', 'brush', 'marker', 'highlighter'].includes(tool)) {
        const points = [...currentPoints, pos];
        setCurrentPoints(points);
        broadcastActiveStroke(points);
      } else {
        setCurrentMousePos(pos);
      }
    }
  };

  // Interaction: Mouse up handler
  const handleMouseUp = () => {
    setIsDrawing(false);
    setDragOffset(null);

    if (tool === 'select' && selectedShape) {
      const finalShape = shapes.find((s) => s.id === selectedShape.id);
      if (finalShape && socket && connectionStatus === 'connected') {
        socket.emit('shape_completed', finalShape); // broadcast finalized drag coordinate
      }
      return;
    }

    if (!startPoint) return;

    const endPoint = currentMousePos;
    const shapeId = Math.random().toString(36).substring(2, 9);
    
    let newShape: Shape | null = null;
    const authorDetails = {
      userId: socket?.id || 'local',
      userName: localStorage.getItem('syncsketch_username') || 'Artist',
      userColor: socket?.id ? (window as any).currentUserColor || '#a855f7' : '#a855f7',
    };

    if (['pen', 'brush', 'marker', 'highlighter'].includes(tool)) {
      if (currentPoints.length < 2) return;
      newShape = {
        id: shapeId,
        type: tool as any,
        color,
        size: brushSize,
        opacity,
        points: currentPoints,
        ...authorDetails,
      };
    } else if (['rectangle', 'circle', 'line', 'arrow'].includes(tool)) {
      newShape = {
        id: shapeId,
        type: tool as any,
        color,
        size: brushSize,
        opacity,
        x1: startPoint.x,
        y1: startPoint.y,
        x2: endPoint.x,
        y2: endPoint.y,
        ...authorDetails,
      };
    }

    if (newShape) {
      broadcastNewShape(newShape);
    }

    setStartPoint(null);
    setCurrentPoints([]);
  };

  // Zoom on wheel center relative to cursor
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    const zoomIntensity = 0.1;
    const mousePos = { x: e.clientX, y: e.clientY };

    // Coordinates before zoom
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const beforeX = (mousePos.x - rect.left - pan.x) / zoom;
    const beforeY = (mousePos.y - rect.top - pan.y) / zoom;

    // Calculate new zoom level
    const newZoom = e.deltaY < 0 
      ? Math.min(zoom + zoomIntensity * zoom, 15) // Limit zoom-in max
      : Math.max(zoom - zoomIntensity * zoom, 0.1); // Limit zoom-out min

    // Adjust pan offsets to keep zoom centered on cursor
    const newPan = {
      x: mousePos.x - rect.left - beforeX * newZoom,
      y: mousePos.y - rect.top - beforeY * newZoom,
    };

    setZoom(newZoom);
    setPan(newPan);
  };

  // Text inputs finalizing
  const finalizeTextInput = () => {
    if (!textInput || !textInput.value.trim() || !socket) {
      setTextInput(null);
      return;
    }

    const pos = getVirtualCoordinates(textInput.x, textInput.y);
    const shapeId = Math.random().toString(36).substring(2, 9);
    
    const newShape: Shape = {
      id: shapeId,
      type: 'text',
      color,
      size: brushSize,
      opacity,
      x: pos.x,
      y: pos.y,
      text: textInput.value,
      fontSize: brushSize * 4 + 14,
      userId: socket.id || 'local',
      userName: localStorage.getItem('syncsketch_username') || 'Artist',
      userColor: (window as any).currentUserColor || '#a855f7',
    };

    broadcastNewShape(newShape);
    setTextInput(null);
  };

  const handleTextInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      finalizeTextInput();
    } else if (e.key === 'Escape') {
      setTextInput(null);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full canvas-grid-dark cursor-crosshair select-none"
      style={{
        cursor: tool === 'select' ? 'default' : tool === 'eraser' ? 'cell' : 'crosshair',
      }}
    >
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        className="block"
      />

      {/* Inline Floating Text Input Element */}
      {textInput && (
        <div
          className="absolute z-50 p-2 rounded-lg border border-purple-500 bg-zinc-950/90 shadow-lg"
          style={{
            left: `${textInput.x}px`,
            top: `${textInput.y - 30}px`,
          }}
        >
          <input
            ref={textInputRef}
            type="text"
            className="w-64 px-2 py-1 bg-transparent text-white border-none outline-hidden focus:ring-0 font-sans"
            placeholder="Type text, press Enter to submit"
            value={textInput.value}
            onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
            onBlur={finalizeTextInput}
            onKeyDown={handleTextInputKeyDown}
          />
        </div>
      )}
    </div>
  );
};
