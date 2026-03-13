"use client";

import { motion } from "framer-motion";

interface AudioControlsProps {
  isMuted: boolean;
  onToggleMute: () => void;
  onLeave: () => void;
}

export default function AudioControls({ isMuted, onToggleMute, onLeave }: AudioControlsProps) {
  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="flex items-center gap-4"
    >
      {/* Mute/Unmute */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onToggleMute}
        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
          isMuted
            ? "bg-gs-red glow-red"
            : "bg-white/10 hover:bg-white/15"
        }`}
        style={{ border: "1px solid rgba(255,255,255,0.1)" }}
      >
        {isMuted ? (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        )}
      </motion.button>

      {/* Leave */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onLeave}
        className="px-6 h-14 rounded-full flex items-center gap-2 text-white font-medium text-sm transition-all"
        style={{
          background: "rgba(165, 0, 52, 0.2)",
          border: "1px solid rgba(165, 0, 52, 0.3)",
        }}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Ayril
      </motion.button>
    </motion.div>
  );
}
