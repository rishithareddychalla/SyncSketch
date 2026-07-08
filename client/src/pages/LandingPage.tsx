import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useSyncSketch } from '../context/SyncSketchContext';
import { Sparkles, ArrowRight, Paintbrush, Zap, Users, Download } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { createRoom, joinRoom, addNotification } = useSyncSketch();
  const [name, setName] = useState(() => localStorage.getItem('syncsketch_username') || '');
  const [inputRoomId, setInputRoomId] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addNotification('Please enter a username to proceed', 'warning');
      return;
    }
    createRoom(name.trim());
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addNotification('Please enter a username to proceed', 'warning');
      return;
    }
    if (!inputRoomId.trim()) {
      addNotification('Please enter a valid Room ID to join', 'warning');
      return;
    }
    joinRoom(inputRoomId.trim(), name.trim());
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        when: 'beforeChildren' as const,
        staggerChildren: 0.15,
      },
    },
  };

  const childVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 120 } },
  };

  const features = [
    { icon: <Zap className="w-4 h-4 text-purple-400" />, title: 'Real-time Sync', desc: 'Instant vector draw replication via Socket.IO' },
    { icon: <Paintbrush className="w-4 h-4 text-pink-400" />, title: 'Rich Toolset', desc: 'Brushes, vectors, custom shapes, and texts' },
    { icon: <Users className="w-4 h-4 text-indigo-400" />, title: 'Team cursors', desc: 'Display live pointing cursors and name cards' },
    { icon: <Download className="w-4 h-4 text-cyan-400" />, title: 'Pro Export', desc: 'Instant high-resolution PNG & PDF rendering' },
  ];

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-6 bg-zinc-950 overflow-hidden font-sans">
      {/* Decorative Blur Orbs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-purple-900/15 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[500px] h-[500px] rounded-full bg-indigo-900/10 blur-3xl pointer-events-none" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="relative z-10 w-full max-w-4xl grid md:grid-cols-5 gap-8 items-center"
      >
        {/* Left 3 Columns: App Info, Hook & Features */}
        <div className="md:col-span-3 flex flex-col gap-6 text-left">
          <motion.div variants={childVariants} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/40 border border-purple-800/30 text-purple-300 text-xs font-semibold w-max select-none">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Introducing SyncSketch 1.0</span>
          </motion.div>

          <motion.h1 variants={childVariants} className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
            Collaborative whiteboard{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              built for creators.
            </span>
          </motion.h1>

          <motion.p variants={childVariants} className="text-sm md:text-base text-zinc-400 max-w-md leading-relaxed">
            SyncSketch provides a low-latency, vector-first sketching environment that empowers teams to brainstorm, design, and sketch together in real time.
          </motion.p>

          {/* Features Grid */}
          <motion.div variants={childVariants} className="grid grid-cols-2 gap-4 mt-2">
            {features.map((f, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-zinc-900/30 border border-zinc-800/30 flex flex-col gap-1.5 backdrop-blur-xs">
                <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  {f.icon}
                </div>
                <h4 className="text-xs font-bold text-zinc-200">{f.title}</h4>
                <p className="text-[10px] text-zinc-500 leading-normal">{f.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right 2 Columns: Onboarding Action Card */}
        <motion.div
          variants={childVariants}
          className="md:col-span-2 p-6 rounded-3xl glass-panel shadow-2xl flex flex-col gap-5 text-left w-full"
        >
          <div>
            <h2 className="text-xl font-bold text-white mb-1">Get Started</h2>
            <p className="text-xs text-zinc-500">Create or join a board with your username.</p>
          </div>

          <div className="flex flex-col gap-4">
            {/* Username Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Username</label>
              <input
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={18}
                className="w-full px-4 py-3 text-sm bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 focus:border-purple-500 rounded-xl outline-hidden text-white transition-all font-sans placeholder-zinc-600 focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="h-[1px] bg-zinc-900 my-1" />

            {/* Creation Form */}
            <form onSubmit={handleCreate} className="flex flex-col">
              <button
                type="submit"
                className="w-full py-3 px-4 bg-purple-600 hover:bg-purple-500 hover:active-glow active:scale-98 text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
              >
                <span>Create New Board</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Separator */}
            <div className="flex items-center justify-center gap-3">
              <div className="h-[1px] flex-1 bg-zinc-900" />
              <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">or</span>
              <div className="h-[1px] flex-1 bg-zinc-900" />
            </div>

            {/* Join Form */}
            <form onSubmit={handleJoin} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Room Code</label>
                <input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={inputRoomId}
                  onChange={(e) => setInputRoomId(e.target.value)}
                  maxLength={10}
                  className="w-full px-4 py-3 text-sm bg-zinc-900 border border-zinc-800 hover:border-zinc-700/80 focus:border-purple-500 rounded-xl outline-hidden text-white transition-all font-mono font-bold uppercase placeholder-zinc-600 text-center tracking-widest focus:ring-1 focus:ring-purple-500"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 active:scale-98 text-zinc-300 hover:text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Join Board</span>
              </button>
            </form>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
