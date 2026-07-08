import type { Shape } from '../types/canvas';
import { drawArrowHead, drawFreehandByType } from './geometry';

// Computes the bounding box for all current shapes on the whiteboard
const getShapesBoundingBox = (shapes: Shape[]) => {
  if (shapes.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  shapes.forEach((shape) => {
    if ('points' in shape) {
      shape.points.forEach((p) => {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      });
    } else if ('x1' in shape) {
      const geom = shape;
      minX = Math.min(minX, geom.x1, geom.x2);
      minY = Math.min(minY, geom.y1, geom.y2);
      maxX = Math.max(maxX, geom.x1, geom.x2);
      maxY = Math.max(maxY, geom.y1, geom.y2);
    } else if ('x' in shape) {
      const txt = shape;
      const width = txt.text.length * (txt.fontSize * 0.6);
      minX = Math.min(minX, txt.x);
      minY = Math.min(minY, txt.y - txt.fontSize);
      maxX = Math.max(maxX, txt.x + width);
      maxY = Math.max(maxY, txt.y);
    }
  });

  // Add padding
  const padding = 20;
  return {
    minX: minX - padding,
    minY: minY - padding,
    maxX: maxX + padding,
    maxY: maxY + padding,
    width: maxX - minX + padding * 2,
    height: maxY - minY + padding * 2,
  };
};

// Main function to draw shapes onto an offscreen canvas
const renderOffscreenCanvas = (shapes: Shape[], scale = 2): HTMLCanvasElement | null => {
  const box = getShapesBoundingBox(shapes);
  if (!box) return null;

  const canvas = document.createElement('canvas');
  canvas.width = box.width * scale;
  canvas.height = box.height * scale;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Scale for high-resolution output
  ctx.scale(scale, scale);
  
  // Shift origin to crop precisely around shapes
  ctx.translate(-box.minX, -box.minY);

  // Render shapes
  shapes.forEach((shape) => {
    ctx.save();
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = shape.size;
    ctx.globalAlpha = shape.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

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
  });

  return canvas;
};

// Export to transparent PNG
export const exportToPNG = (shapes: Shape[], fileName = 'syncsketch-board') => {
  const canvas = renderOffscreenCanvas(shapes, 2);
  if (!canvas) return false;

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `${fileName}.png`;
  link.href = dataUrl;
  link.click();
  return true;
};

// Export to PDF using print dialog
export const exportToPDF = (shapes: Shape[], fileName = 'syncsketch-board') => {
  const canvas = renderOffscreenCanvas(shapes, 2);
  if (!canvas) return false;

  const dataUrl = canvas.toDataURL('image/png');
  
  const printWindow = window.open('', '_blank');
  if (!printWindow) return false;

  printWindow.document.write(`
    <html>
      <head>
        <title>${fileName}</title>
        <style>
          body {
            margin: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            background-color: #ffffff;
          }
          img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
          @page {
            size: landscape;
            margin: 0;
          }
          @media print {
            body {
              background: none;
            }
          }
        </style>
      </head>
      <body>
        <img src="${dataUrl}" />
        <script>
          window.onload = () => {
            setTimeout(() => {
              window.print();
              window.close();
            }, 250);
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
  return true;
};
