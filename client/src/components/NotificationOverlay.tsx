import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncSketch } from '../context/SyncSketchContext';
import { Info, CheckCircle2, AlertTriangle, X } from 'lucide-react';

export const NotificationOverlay: React.FC = () => {
  const { notifications, removeNotification } = useSyncSketch();

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default:
        return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  const getColorStyles = (type: string) => {
    switch (type) {
      case 'success':
        return 'border-green-500/20 bg-green-950/10 text-green-200';
      case 'warning':
        return 'border-amber-500/20 bg-amber-950/10 text-amber-200';
      default:
        return 'border-blue-500/20 bg-blue-950/10 text-blue-200';
    }
  };

  return (
    <div className="absolute bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
      <AnimatePresence>
        {notifications.map((n) => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: -10 }}
            transition={{ type: 'spring', stiffness: 260, damping: 25 }}
            className={`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-xl border backdrop-blur-md shadow-2xl ${getColorStyles(
              n.type
            )}`}
          >
            <div className="flex items-center gap-2.5">
              {getIcon(n.type)}
              <span className="text-xs font-semibold font-sans">{n.message}</span>
            </div>
            <button
              onClick={() => removeNotification(n.id)}
              className="text-zinc-500 hover:text-zinc-300 p-0.5 rounded-md hover:bg-white/5 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
