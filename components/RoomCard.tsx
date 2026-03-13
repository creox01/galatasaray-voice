"use client";

import { motion } from "framer-motion";
import Link from "next/link";

interface RoomCardProps {
  room: {
    id: string;
    name: string;
    matchInfo: string | null;
    participants: number;
    host: { name: string | null; image: string | null };
    createdAt: string;
  };
}

export default function RoomCard({ room }: RoomCardProps) {
  return (
    <Link href={`/room/${room.id}`}>
      <motion.div
        whileHover={{ scale: 1.02, y: -2 }}
        whileTap={{ scale: 0.98 }}
        className="glass-card p-5 cursor-pointer transition-all duration-300"
      >
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 pulse-live" />
            <span className="text-xs text-green-400 font-medium uppercase tracking-wider">
              Canli
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "rgba(253, 185, 19, 0.1)" }}>
            <svg className="w-3.5 h-3.5 text-gs-yellow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-xs font-semibold text-gs-yellow">
              {room.participants}
            </span>
          </div>
        </div>

        <h3 className="text-white font-semibold text-base mb-1 truncate">
          {room.name}
        </h3>

        {room.matchInfo && (
          <p className="text-gs-text-muted text-sm mb-3 truncate">
            {room.matchInfo}
          </p>
        )}

        <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
          {room.host.image && (
            <img src={room.host.image} alt="" className="w-5 h-5 rounded-full" />
          )}
          <span className="text-xs text-gs-text-muted">
            {room.host.name}
          </span>
        </div>
      </motion.div>
    </Link>
  );
}
