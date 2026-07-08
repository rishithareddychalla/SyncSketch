import React, { useState } from 'react';
import { useSyncSketch } from '../context/SyncSketchContext';
import { Copy, Check, LogOut, Users, Wifi, WifiOff } from 'lucide-react';

export const Header: React.FC = () => {
  const {
    roomId,
    users,
    currentUser,
    connectionStatus,
    leaveRoom,
    addNotification,
  } = useSyncSketch();

  const [copied, setCopied] = useState(false);

  const handleCopyRoomId = () => {
    if (!roomId) return;
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    addNotification('Room ID copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className="absolute top-4 left-4 right-4 z-20 pointer-events-none flex items-center justify-between">
      {/* Left side: Logo & Connection Indicator */}
      <div className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl glass-panel shadow-lg">
        <div className="flex items-center gap-2">
          <span className="text-xl">🎨</span>
          <span className="text-sm font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent select-none font-sans">
            SyncSketch
          </span>
        </div>
        
        <div className="w-[1px] h-4 bg-zinc-800" />
        
        {/* Network Status */}
        <div
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
            connectionStatus === 'connected'
              ? 'text-green-400 bg-green-950/20'
              : 'text-red-400 bg-red-950/20'
          }`}
        >
          {connectionStatus === 'connected' ? (
            <>
              <Wifi className="w-3 h-3 animate-pulse" />
              <span>LIVE</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3 h-3" />
              <span>OFFLINE</span>
            </>
          )}
        </div>
      </div>

      {/* Right side: Room ID copy, avatars, and leave room controls */}
      {roomId && (
        <div className="pointer-events-auto flex items-center gap-4">
          {/* Room details */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass-panel-light text-zinc-300">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Room ID:</span>
            <span className="text-xs font-mono font-bold text-white bg-zinc-900 px-2 py-0.5 rounded-md border border-zinc-800">
              {roomId}
            </span>
            <button
              onClick={handleCopyRoomId}
              className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
              title="Copy Room ID"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* User avatars stack */}
          <div className="flex items-center gap-1 px-3 py-1.5 rounded-xl glass-panel-light">
            <Users className="w-3.5 h-3.5 text-zinc-400 mr-1" />
            <div className="flex -space-x-2 overflow-hidden">
              {users.slice(0, 5).map((user) => {
                const isSelf = user.id === currentUser?.id;
                return (
                  <div
                    key={user.id}
                    className="inline-block h-6 w-6 rounded-full ring-2 ring-zinc-950 flex items-center justify-center text-[9px] font-extrabold text-white transition-transform hover:-translate-y-1 hover:z-30 cursor-pointer"
                    style={{ backgroundColor: user.color }}
                    title={`${user.name} ${isSelf ? '(You)' : ''}`}
                  >
                    {getInitials(user.name)}
                  </div>
                );
              })}
              {users.length > 5 && (
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-850 ring-2 ring-zinc-950 text-[8px] font-bold text-zinc-400"
                  title={`${users.length - 5} more users`}
                >
                  +{users.length - 5}
                </div>
              )}
            </div>
          </div>

          {/* Leave Button */}
          <button
            onClick={leaveRoom}
            className="flex items-center gap-2 py-2 px-3.5 rounded-xl bg-red-950/20 hover:bg-red-950/40 text-red-400 hover:text-red-300 border border-red-500/10 hover:border-red-500/30 text-xs font-bold transition-all duration-200 cursor-pointer active:scale-95 shadow-md"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>
      )}
    </div>
  );
};
