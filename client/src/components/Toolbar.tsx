import React from 'react';
import { motion } from 'framer-motion';
import { useSyncSketch } from '../context/SyncSketchContext';
import type { Tool } from '../types/canvas';
import {
  MousePointer2,
  Pencil,
  Brush,
  Highlighter,
  Eraser,
  Square,
  Circle,
  Minus,
  MoveRight,
  Type
} from 'lucide-react';

interface ToolItem {
  id: Tool;
  icon: React.ReactNode;
  label: string;
  shortcut: string;
}

export const Toolbar: React.FC = () => {
  const { tool, setTool } = useSyncSketch();

  const tools: ToolItem[] = [
    { id: 'select', icon: <MousePointer2 className="w-5 h-5" />, label: 'Selection', shortcut: 'V' },
    { id: 'pen', icon: <Pencil className="w-5 h-5" />, label: 'Pen', shortcut: 'P' },
    { id: 'brush', icon: <Brush className="w-5 h-5" />, label: 'Brush', shortcut: 'B' },
    { id: 'marker', icon: <Highlighter className="w-5 h-5" />, label: 'Marker', shortcut: 'M' },
    { id: 'highlighter', icon: <Highlighter className="w-5 h-5 rotate-180 text-yellow-400" />, label: 'Highlighter', shortcut: 'H' },
    { id: 'rectangle', icon: <Square className="w-5 h-5" />, label: 'Rectangle', shortcut: 'R' },
    { id: 'circle', icon: <Circle className="w-5 h-5" />, label: 'Circle', shortcut: 'O' },
    { id: 'line', icon: <Minus className="w-5 h-5 rotate-45" />, label: 'Line', shortcut: 'L' },
    { id: 'arrow', icon: <MoveRight className="w-5 h-5" />, label: 'Arrow', shortcut: 'A' },
    { id: 'text', icon: <Type className="w-5 h-5" />, label: 'Text', shortcut: 'T' },
    { id: 'eraser', icon: <Eraser className="w-5 h-5" />, label: 'Eraser', shortcut: 'E' },
  ];

  // Listen to keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcut inputs inside active forms or inputs (e.g. typing in chat/text-tool)
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      const matchedTool = tools.find((t) => t.shortcut === key);
      if (matchedTool) {
        setTool(matchedTool.id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setTool]);

  return (
    <motion.div
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', damping: 20 }}
      className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-2 rounded-2xl glass-panel shadow-2xl"
      role="toolbar"
      aria-label="Drawing tools"
    >
      {tools.map((item) => {
        const isActive = tool === item.id;
        return (
          <div key={item.id} className="relative group">
            <button
              onClick={() => setTool(item.id)}
              className={`p-2.5 rounded-xl transition-all duration-200 flex items-center justify-center relative outline-hidden focus:ring-2 focus:ring-purple-500/50 ${
                isActive
                  ? 'bg-purple-600 text-white shadow-lg active-glow'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
              aria-label={`${item.label} (${item.shortcut})`}
              aria-pressed={isActive}
            >
              {item.icon}
            </button>

            {/* Tooltip */}
            <div className="absolute top-14 left-1/2 -translate-x-1/2 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-150 pointer-events-none z-50">
              <div className="px-2 py-1 bg-zinc-950/90 border border-zinc-800 rounded-md shadow-lg flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-[11px] text-zinc-300 font-medium">{item.label}</span>
                <kbd className="px-1 py-0.5 text-[9px] bg-zinc-800 text-zinc-400 rounded-sm font-semibold border border-zinc-700/50">
                  {item.shortcut}
                </kbd>
              </div>
            </div>
          </div>
        );
      })}
    </motion.div>
  );
};
