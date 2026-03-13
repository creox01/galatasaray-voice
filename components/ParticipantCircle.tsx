"use client";

import { motion } from "framer-motion";

interface ParticipantCircleProps {
  name: string;
  image: string;
  isMuted: boolean;
  isSpeaking: boolean;
  isLocal?: boolean;
}

export default function ParticipantCircle({
  name,
  image,
  isMuted,
  isSpeaking,
  isLocal,
}: ParticipantCircleProps) {
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      className="flex flex-col items-center gap-2"
    >
      <div className="relative">
        <motion.div
          animate={
            isSpeaking
              ? {
                  boxShadow: [
                    "0 0 0 0px rgba(253, 185, 19, 0.4)",
                    "0 0 0 12px rgba(253, 185, 19, 0)",
                  ],
                }
              : {}
          }
          transition={{ duration: 1, repeat: Infinity }}
          className={`w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden border-2 transition-all duration-300 ${
            isSpeaking
              ? "border-gs-yellow glow-speaking"
              : "border-white/10"
          }`}
        >
          {image ? (
            <img src={image} alt={name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full gs-gradient flex items-center justify-center text-white font-bold text-xl">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
        </motion.div>

        {/* Mute indicator */}
        {isMuted && (
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gs-red flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          </div>
        )}

        {/* Local user indicator */}
        {isLocal && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gs-yellow flex items-center justify-center">
            <span className="text-[8px] font-bold text-black">Sen</span>
          </div>
        )}
      </div>

      <span className="text-xs text-gs-text-muted font-medium max-w-[80px] truncate text-center">
        {isLocal ? "Sen" : name}
      </span>
    </motion.div>
  );
}
