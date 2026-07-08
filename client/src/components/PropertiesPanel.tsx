import React from 'react';
import { motion } from 'framer-motion';
import { useSyncSketch } from '../context/SyncSketchContext';
import { exportToPNG, exportToPDF } from '../utils/export';
import {
  Undo2,
  Redo2,
  Trash2,
  Download,
  Sliders,
  Palette,
  Eye,
  FileImage,
  FileText
} from 'lucide-react';

export const PropertiesPanel: React.FC = () => {
  const {
    shapes,
    color,
    setColor,
    brushSize,
    setBrushSize,
    opacity,
    setOpacity,
    undo,
    redo,
    clearCanvas,
    canUndo,
    canRedo,
    tool,
    addNotification,
  } = useSyncSketch();

  const presets = [
    '#ffffff', // White
    '#9ca3af', // Gray
    '#ef4444', // Red
    '#f97316', // Orange
    '#eab308', // Yellow
    '#22c55e', // Green
    '#06b6d4', // Teal
    '#3b82f6', // Blue
    '#6366f1', // Indigo
    '#a855f7', // Purple
    '#ec4899', // Pink
  ];

  const handleExportPNG = () => {
    if (shapes.length === 0) {
      addNotification('Cannot export an empty canvas', 'warning');
      return;
    }
    const success = exportToPNG(shapes);
    if (success) {
      addNotification('Canvas exported as PNG successfully!', 'success');
    } else {
      addNotification('PNG export failed', 'warning');
    }
  };

  const handleExportPDF = () => {
    if (shapes.length === 0) {
      addNotification('Cannot export an empty canvas', 'warning');
      return;
    }
    const success = exportToPDF(shapes);
    if (success) {
      addNotification('Print/PDF window opened', 'success');
    } else {
      addNotification('PDF export failed', 'warning');
    }
  };

  // Hide property inputs for tools that don't use them (e.g. selection, eraser)
  const showStylingControls = ['pen', 'brush', 'marker', 'highlighter', 'rectangle', 'circle', 'line', 'arrow', 'text'].includes(tool);

  return (
    <motion.div
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', damping: 20 }}
      className="absolute left-4 top-24 z-30 flex flex-col gap-5 p-4 rounded-2xl glass-panel shadow-2xl w-64 max-h-[80vh] overflow-y-auto no-scrollbar"
    >
      {/* 1. Styling Controls Section */}
      {showStylingControls ? (
        <div className="flex flex-col gap-4">
          {/* Stroke / Fill Color */}
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              Color Palette
            </label>
            
            {/* Color Grid */}
            <div className="grid grid-cols-6 gap-1.5">
              {presets.map((preset) => {
                const isSelected = color.toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    onClick={() => setColor(preset)}
                    className="w-7 h-7 rounded-lg cursor-pointer border hover:scale-105 active:scale-95 transition-all duration-150 relative"
                    style={{
                      backgroundColor: preset,
                      borderColor: isSelected ? '#a855f7' : 'rgba(255,255,255,0.1)',
                      boxShadow: isSelected ? '0 0 8px rgba(168, 85, 247, 0.4)' : 'none',
                    }}
                    title={preset}
                  >
                    {isSelected && (
                      <span className="absolute inset-0 m-auto w-1.5 h-1.5 rounded-full bg-zinc-950 shadow-sm" />
                    )}
                  </button>
                );
              })}
              
              {/* Custom Picker Button */}
              <div className="w-7 h-7 rounded-lg border border-dashed border-zinc-700 hover:border-zinc-500 transition-all flex items-center justify-center relative cursor-pointer group">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span className="text-zinc-500 group-hover:text-zinc-300 text-lg font-bold">+</span>
              </div>
            </div>
          </div>

          {/* Stroke Width Slider */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                Thickness
              </label>
              <span className="text-xs text-zinc-300 font-mono font-medium">{brushSize}px</span>
            </div>
            <input
              type="range"
              min="2"
              max="32"
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="w-full accent-purple-500 bg-zinc-800 rounded-lg appearance-none h-1 cursor-pointer"
            />
          </div>

          {/* Opacity Slider */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Opacity
              </label>
              <span className="text-xs text-zinc-300 font-mono font-medium">{Math.round(opacity * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full accent-purple-500 bg-zinc-800 rounded-lg appearance-none h-1 cursor-pointer"
            />
          </div>
          <div className="h-[1px] bg-zinc-800 my-1" />
        </div>
      ) : (
        <div className="text-xs text-zinc-500 italic text-center py-2">
          No styling configurations for {tool}
        </div>
      )}

      {/* 2. Actions & Operations Section */}
      <div className="flex flex-col gap-3">
        <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
          Actions
        </label>
        
        {/* Undo / Redo */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={undo}
            disabled={!canUndo}
            className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all duration-200 ${
              canUndo
                ? 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800/80 active:scale-95'
                : 'bg-zinc-950/40 border-zinc-900/60 text-zinc-600 cursor-not-allowed'
            }`}
            title="Undo last stroke"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>

          <button
            onClick={redo}
            disabled={!canRedo}
            className={`py-2 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all duration-200 ${
              canRedo
                ? 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800/80 active:scale-95'
                : 'bg-zinc-950/40 border-zinc-900/60 text-zinc-600 cursor-not-allowed'
            }`}
            title="Redo last stroke"
          >
            <Redo2 className="w-3.5 h-3.5" />
            Redo
          </button>
        </div>

        {/* Clear Workspace */}
        <button
          onClick={clearCanvas}
          className="py-2 px-3 rounded-xl border border-red-500/20 hover:border-red-500/40 bg-red-950/10 hover:bg-red-950/30 text-red-400 hover:text-red-300 text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-2 active:scale-95"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Board
        </button>

        <div className="h-[1px] bg-zinc-800 my-1" />

        {/* Export Buttons */}
        <div className="flex flex-col gap-2">
          <label className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            Export Canvas
          </label>
          <button
            onClick={handleExportPNG}
            className="w-full py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 active:scale-95 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200"
          >
            <FileImage className="w-3.5 h-3.5 text-zinc-400" />
            Save as PNG Image
          </button>
          <button
            onClick={handleExportPDF}
            className="w-full py-2 px-3 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 active:scale-95 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-2 transition-all duration-200"
          >
            <FileText className="w-3.5 h-3.5 text-zinc-400" />
            Save as PDF
          </button>
        </div>
      </div>
    </motion.div>
  );
};
