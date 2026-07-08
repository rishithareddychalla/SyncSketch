import type { Shape, Point } from '../types/canvas';

// Distance between two points
export const distance = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

// Check if a point is close to a line segment
export const isPointNearLine = (x: number, y: number, x1: number, y1: number, x2: number, y2: number, maxDistance = 6) => {
  const A = x - x1;
  const B = y - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) {
    param = dot / lenSq;
  }

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = x - xx;
  const dy = y - yy;
  return Math.sqrt(dx * dx + dy * dy) < maxDistance;
};

// Check if a point is inside a rectangle
export const isPointInRect = (x: number, y: number, x1: number, y1: number, x2: number, y2: number) => {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  return x >= minX && x <= maxX && y >= minY && y <= maxY;
};

// Check if a point is close to a circle outline or inside
export const isPointNearCircle = (x: number, y: number, x1: number, y1: number, x2: number, y2: number, maxDistance = 6) => {
  const radius = distance({ x: x1, y: y1 }, { x: x2, y: y2 });
  const dist = distance({ x, y }, { x: x1, y: y1 });
  return Math.abs(dist - radius) < maxDistance || dist < radius;
};

// Main hit-testing utility
export const isPointOnShape = (x: number, y: number, shape: Shape): boolean => {
  switch (shape.type) {
    case 'pen':
    case 'brush':
    case 'marker':
    case 'highlighter': {
      // Check if near any point in freehand path
      for (let i = 0; i < shape.points.length; i++) {
        const pt = shape.points[i];
        if (distance({ x, y }, pt) < shape.size + 4) {
          return true;
        }
      }
      return false;
    }
    case 'rectangle':
      return isPointInRect(x, y, shape.x1, shape.y1, shape.x2, shape.y2);
    case 'circle':
      return isPointNearCircle(x, y, shape.x1, shape.y1, shape.x2, shape.y2);
    case 'line':
      return isPointNearLine(x, y, shape.x1, shape.y1, shape.x2, shape.y2);
    case 'arrow':
      return isPointNearLine(x, y, shape.x1, shape.y1, shape.x2, shape.y2, 8);
    case 'text':
      // Basic bounding box for text
      const width = shape.text.length * (shape.fontSize * 0.6);
      const height = shape.fontSize;
      return x >= shape.x && x <= shape.x + width && y >= shape.y - height && y <= shape.y;
    default:
      return false;
  }
};

// Draw an arrow head
export const drawArrowHead = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, size: number) => {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - size * Math.cos(angle - Math.PI / 6),
    y2 - size * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    x2 - size * Math.cos(angle + Math.PI / 6),
    y2 - size * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
};

// ─── Base smooth curve path helper (does NOT stroke, just builds the path) ───
const buildSmoothPath = (ctx: CanvasRenderingContext2D, points: Point[]) => {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);

  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y);
    return;
  }

  let i;
  for (i = 1; i < points.length - 2; i++) {
    const xc = (points[i].x + points[i + 1].x) / 2;
    const yc = (points[i].y + points[i + 1].y) / 2;
    ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
  }
  ctx.quadraticCurveTo(
    points[i].x,
    points[i].y,
    points[i + 1].x,
    points[i + 1].y
  );
};

// ─── PEN: Clean, precise, smooth thin strokes ───
export const drawPen = (ctx: CanvasRenderingContext2D, points: Point[]) => {
  if (points.length < 2) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  buildSmoothPath(ctx, points);
  ctx.stroke();
};

// ─── BRUSH: Soft, painterly, multi-pass textured strokes ───
export const drawBrush = (ctx: CanvasRenderingContext2D, points: Point[]) => {
  if (points.length < 2) return;

  const baseWidth = ctx.lineWidth;
  const baseAlpha = ctx.globalAlpha;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Core stroke — slightly thicker and semi-transparent for a soft center
  ctx.lineWidth = baseWidth * 1.6;
  ctx.globalAlpha = baseAlpha * 0.45;
  buildSmoothPath(ctx, points);
  ctx.stroke();

  // Outer soft halo — wide & very translucent
  ctx.lineWidth = baseWidth * 2.8;
  ctx.globalAlpha = baseAlpha * 0.12;
  buildSmoothPath(ctx, points);
  ctx.stroke();

  // Inner crisp stroke for definition
  ctx.lineWidth = baseWidth * 0.7;
  ctx.globalAlpha = baseAlpha * 0.7;
  buildSmoothPath(ctx, points);
  ctx.stroke();

  // Restore
  ctx.lineWidth = baseWidth;
  ctx.globalAlpha = baseAlpha;
};

// ─── MARKER: Chisel/flat-tip, semi-transparent, squared edges ───
export const drawMarker = (ctx: CanvasRenderingContext2D, points: Point[]) => {
  if (points.length < 2) return;

  const baseWidth = ctx.lineWidth;
  const baseAlpha = ctx.globalAlpha;

  // Marker characteristics: square caps, wider, semi-transparent
  ctx.lineCap = 'square';
  ctx.lineJoin = 'bevel';
  ctx.lineWidth = baseWidth * 2.2;
  ctx.globalAlpha = baseAlpha * 0.55;

  buildSmoothPath(ctx, points);
  ctx.stroke();

  // Restore
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = baseWidth;
  ctx.globalAlpha = baseAlpha;
};

// ─── HIGHLIGHTER: Wide, flat, transparent band (like a real highlighter) ───
export const drawHighlighter = (ctx: CanvasRenderingContext2D, points: Point[]) => {
  if (points.length < 2) return;

  const baseWidth = ctx.lineWidth;
  const baseAlpha = ctx.globalAlpha;

  // Wide flat band with butt caps for sharp rectangular edges
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'bevel';
  ctx.lineWidth = baseWidth * 3.5;
  ctx.globalAlpha = baseAlpha * 0.35;

  buildSmoothPath(ctx, points);
  ctx.stroke();

  // Restore
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = baseWidth;
  ctx.globalAlpha = baseAlpha;
};

// ─── Legacy compatibility wrapper (used by drawFreehand calls) ───
export const drawFreehand = (ctx: CanvasRenderingContext2D, points: Point[]) => {
  drawPen(ctx, points);
};

// ─── Dispatcher: choose drawing style based on tool type ───
export const drawFreehandByType = (
  ctx: CanvasRenderingContext2D,
  points: Point[],
  toolType: string
) => {
  switch (toolType) {
    case 'brush':
      drawBrush(ctx, points);
      break;
    case 'marker':
      drawMarker(ctx, points);
      break;
    case 'highlighter':
      drawHighlighter(ctx, points);
      break;
    case 'pen':
    default:
      drawPen(ctx, points);
      break;
  }
};
