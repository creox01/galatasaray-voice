"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Socket } from "socket.io-client";

interface FloatingEmoji {
  id: string;
  type: string;
  emoji: string;
  x: number;
  userName: string;
}

const REACTIONS = [
  { type: "goal", emoji: "\u26BD", label: "Gol!" },
  { type: "fire", emoji: "\uD83D\uDD25", label: "Yaniyoruz" },
  { type: "clap", emoji: "\uD83D\uDC4F", label: "Alkis" },
  { type: "lion", emoji: "\uD83E\uDD81", label: "Aslan" },
  { type: "cry", emoji: "\uD83D\uDE2D", label: "Hayir" },
  { type: "angry", emoji: "\uD83E\uDD2C", label: "Faul!" },
  { type: "heart", emoji: "\uD83D\uDC9B", label: "GS" },
  { type: "trophy", emoji: "\uD83C\uDFC6", label: "Sampiyon" },
];

interface EmojiReactionsProps {
  socket: Socket | null;
  roomId: string;
  userName: string;
}

export default function EmojiReactions({ socket, roomId, userName }: EmojiReactionsProps) {
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);

  const addFloatingEmoji = useCallback((type: string, emojiUserName: string) => {
    const emoji = REACTIONS.find((r) => r.type === type);
    if (!emoji) return;

    const id = `${Date.now()}-${Math.random()}`;
    const x = 10 + Math.random() * 80;

    setFloatingEmojis((prev) => [...prev, { id, type, emoji: emoji.emoji, x, userName: emojiUserName }]);

    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((e) => e.id !== id));
    }, 2500);
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleReaction = (data: { type: string; userName: string; id: string }) => {
      addFloatingEmoji(data.type, data.userName);
    };

    socket.on("emoji-reaction", handleReaction);
    return () => { socket.off("emoji-reaction", handleReaction); };
  }, [socket, addFloatingEmoji]);

  const sendReaction = (type: string) => {
    if (!socket) return;
    socket.emit("emoji-reaction", { roomId, emoji: { type, userName } });
  };

  return (
    <>
      {/* Floating emojis overlay */}
      <div className="fixed inset-0 pointer-events-none z-40 overflow-hidden">
        <AnimatePresence>
          {floatingEmojis.map((fe) => (
            <motion.div
              key={fe.id}
              initial={{ opacity: 1, y: window.innerHeight - 100, scale: 0.5 }}
              animate={{ opacity: 0, y: 100, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.5, ease: "easeOut" }}
              className="absolute text-4xl"
              style={{ left: `${fe.x}%` }}
            >
              {fe.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Reaction buttons */}
      <div className="flex flex-wrap gap-2 justify-center">
        {REACTIONS.map((reaction) => (
          <motion.button
            key={reaction.type}
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.85 }}
            onClick={() => sendReaction(reaction.type)}
            className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-all hover:bg-white/5"
            title={reaction.label}
          >
            <span className="text-2xl">{reaction.emoji}</span>
            <span className="text-[9px] text-gs-text-muted">{reaction.label}</span>
          </motion.button>
        ))}
      </div>
    </>
  );
}
