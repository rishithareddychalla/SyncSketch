import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSyncSketch } from '../context/SyncSketchContext';
import { MessageSquare, Send, X } from 'lucide-react';

export const ChatPanel: React.FC = () => {
  const {
    chatMessages,
    sendChatMessage,
    isChatOpen,
    setIsChatOpen,
    unreadChatCount,
    setUnreadChatCount,
    users,
    currentUser,
    typingUsers,
    setLocalTypingStatus,
  } = useSyncSketch();

  const [messageText, setMessageText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-scroll messages to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isChatOpen) {
      scrollToBottom();
      setUnreadChatCount(0); // Clear unread on open
    }
  }, [chatMessages, isChatOpen, setUnreadChatCount]);

  // Handle typing statuses
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageText(e.target.value);
    
    // Broadcast typing state
    setLocalTypingStatus(true);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setLocalTypingStatus(false);
    }, 1500);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    sendChatMessage(messageText.trim());
    setMessageText('');
    setLocalTypingStatus(false);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  const insertEmoji = (emoji: string) => {
    setMessageText((prev) => prev + emoji);
  };

  // Determine typing users
  const typingNames = Object.entries(typingUsers)
    .filter(([id, typing]) => typing && id !== currentUser?.id)
    .map(([id]) => users.find((u) => u.id === id)?.name)
    .filter(Boolean);

  const renderTypingText = () => {
    if (typingNames.length === 0) return null;
    if (typingNames.length === 1) return `${typingNames[0]} is typing...`;
    if (typingNames.length === 2) return `${typingNames[0]} and ${typingNames[1]} are typing...`;
    return 'Multiple users are typing...';
  };

  const emojis = ['👍', '🔥', '🎨', '🚀', '💯', '❤️', '👏', '😂', '💡'];

  return (
    <>
      {/* Floating Toggle Button — bottom-right corner, always visible */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 right-6 z-50 p-3.5 rounded-2xl glass-panel hover:bg-zinc-800/80 active:scale-95 transition-all text-zinc-300 hover:text-white shadow-2xl flex items-center justify-center cursor-pointer group"
          aria-label="Open room chat"
        >
          <MessageSquare className="w-5 h-5 group-hover:scale-110 transition-transform" />
          {unreadChatCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-purple-600 text-white text-[10px] font-bold min-w-[20px] text-center py-0.5 rounded-full border-2 border-zinc-950 animate-bounce">
              {unreadChatCount}
            </span>
          )}
        </button>
      )}

      {/* Slide-out Chat Panel */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ x: 320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 320, opacity: 0 }}
            transition={{ type: 'spring', damping: 22 }}
            className="fixed right-4 top-20 bottom-4 z-50 w-80 glass-panel shadow-2xl rounded-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/45">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-bold text-zinc-100">Room Chat</h3>
              </div>
              <button
                onClick={() => setIsChatOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 no-scrollbar bg-zinc-950/15">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-4">
                  <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 mb-2">
                    💬
                  </div>
                  <p className="text-xs text-zinc-500">No messages yet. Send one to start the conversation!</p>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isOwnMessage = msg.userId === currentUser?.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[85%] ${isOwnMessage ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                    >
                      {/* Sender Tag */}
                      <span
                        className="text-[10px] font-semibold mb-1 px-1.5 py-0.5 rounded-sm"
                        style={{
                          color: msg.userColor,
                          backgroundColor: `${msg.userColor}10`,
                        }}
                      >
                        {isOwnMessage ? 'You' : msg.userName}
                      </span>
                      
                      {/* Bubble */}
                      <div
                        className={`px-3 py-2 rounded-2xl text-xs leading-relaxed border ${
                          isOwnMessage
                            ? 'bg-purple-600/90 border-purple-500 text-white rounded-tr-none'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-100 rounded-tl-none'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Time */}
                      <span className="text-[8px] text-zinc-500 mt-1 font-mono">{msg.timestamp}</span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Typing Indicator */}
            {typingNames.length > 0 && (
              <div className="px-4 py-1.5 bg-zinc-950/25 border-t border-zinc-900/60 flex items-center gap-2">
                <span className="flex gap-0.5">
                  <span className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-1 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </span>
                <span className="text-[10px] text-zinc-400 font-medium italic">{renderTypingText()}</span>
              </div>
            )}

            {/* Quick Emoji Bar */}
            <div className="px-3 py-1.5 bg-zinc-950/40 border-t border-zinc-900 flex items-center justify-around">
              {emojis.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => insertEmoji(emoji)}
                  className="hover:scale-125 transition-transform text-sm cursor-pointer p-0.5"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form onSubmit={handleSend} className="p-3 bg-zinc-950/60 border-t border-zinc-800 flex items-center gap-2">
              <input
                type="text"
                placeholder="Send message..."
                value={messageText}
                onChange={handleInputChange}
                className="flex-1 px-3 py-2 text-xs bg-zinc-900 border border-zinc-800 rounded-xl outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500 text-white font-sans placeholder-zinc-500"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                className={`p-2 rounded-xl transition-all ${
                  messageText.trim()
                    ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer active:scale-95'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
