"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Socket } from "socket.io-client";

interface ChatMessage {
  id: string;
  content: string;
  userName: string;
  userImage: string;
  timestamp: number;
}

interface TextChatProps {
  socket: Socket | null;
  roomId: string;
  userName: string;
  userImage: string;
}

export default function TextChat({ socket, roomId, userName, userImage }: TextChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
      if (!isOpen) {
        setUnread((prev) => prev + 1);
      }
    };

    socket.on("chat-message", handleMessage);
    return () => { socket.off("chat-message", handleMessage); };
  }, [socket, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isOpen) setUnread(0);
  }, [isOpen]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;

    const message: ChatMessage = {
      id: `${Date.now()}-${Math.random()}`,
      content: input.trim(),
      userName,
      userImage,
      timestamp: Date.now(),
    };

    socket.emit("chat-message", { roomId, message });
    setInput("");
  };

  return (
    <>
      {/* Toggle button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-12 h-12 rounded-full flex items-center justify-center transition-all"
        style={{
          background: isOpen ? "rgba(253, 185, 19, 0.15)" : "rgba(255,255,255,0.08)",
          border: `1px solid ${isOpen ? "rgba(253, 185, 19, 0.3)" : "rgba(255,255,255,0.1)"}`,
        }}
      >
        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        {unread > 0 && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gs-red flex items-center justify-center">
            <span className="text-[10px] font-bold text-white">{unread}</span>
          </div>
        )}
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 20, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 20, scale: 0.95 }}
            className="fixed right-4 bottom-24 w-80 max-h-96 z-30 glass-card flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <span className="text-sm font-semibold text-white">Sohbet</span>
              <button onClick={() => setIsOpen(false)} className="text-gs-text-muted hover:text-white transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px] max-h-[280px]">
              {messages.length === 0 && (
                <p className="text-xs text-gs-text-muted text-center mt-8">
                  Henuz mesaj yok. Ilk mesaji sen gonder!
                </p>
              )}
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2"
                >
                  {msg.userImage ? (
                    <img src={msg.userImage} alt="" className="w-6 h-6 rounded-full flex-shrink-0 mt-0.5" />
                  ) : (
                    <div className="w-6 h-6 rounded-full gs-gradient flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="text-[10px] text-gs-yellow font-medium">
                      {msg.userName}
                    </span>
                    <p className="text-sm text-white/90 leading-relaxed">{msg.content}</p>
                  </div>
                </motion.div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={sendMessage} className="px-3 py-3" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Mesaj yaz..."
                  className="flex-1 px-3 py-2 rounded-xl text-sm text-white placeholder-gs-text-muted outline-none"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="px-3 py-2 rounded-xl gs-gradient text-white text-sm font-medium disabled:opacity-30 transition-opacity"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
