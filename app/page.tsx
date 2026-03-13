"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import RoomCard from "@/components/RoomCard";
import CreateRoomModal from "@/components/CreateRoomModal";
import MatchCalendar from "@/components/MatchCalendar";

interface Room {
  id: string;
  name: string;
  matchInfo: string | null;
  participants: number;
  host: { name: string | null; image: string | null };
  createdAt: string;
}

export default function Home() {
  const { data: session } = useSession();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/rooms");
      const data = await res.json();
      setRooms(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
    const interval = setInterval(fetchRooms, 10000);
    return () => clearInterval(interval);
  }, [fetchRooms]);

  return (
    <div className="min-h-screen bg-pattern">
      <Navbar />

      <main className="pt-24 pb-12 px-4 max-w-6xl mx-auto">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-3 tracking-tight">
            Mac Zamani{" "}
            <span className="gs-gradient-text">Bir Arada</span>
          </h1>
          <p className="text-gs-text-muted text-base md:text-lg max-w-md mx-auto">
            Nerede olursan ol, Galatasaray maclarini arkadaslarinla sesli sohbet odalarinda izle
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main content */}
          <div className="lg:col-span-3">
            {/* Create room button */}
            {session?.user && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mb-6"
              >
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="w-full py-4 rounded-2xl text-sm font-semibold text-white transition-all hover:opacity-90 flex items-center justify-center gap-2"
                  style={{
                    background: "linear-gradient(135deg, rgba(165, 0, 52, 0.3), rgba(253, 185, 19, 0.3))",
                    border: "1px solid rgba(253, 185, 19, 0.2)",
                  }}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Yeni Oda Olustur
                </button>
              </motion.div>
            )}

            {/* Active rooms heading */}
            <div className="flex items-center gap-2 mb-4">
              <div className="w-2 h-2 rounded-full bg-green-400 pulse-live" />
              <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
                Aktif Odalar
              </h2>
              <span className="text-xs text-gs-text-muted">({rooms.length})</span>
            </div>

            {/* Room grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="glass-card p-5 animate-pulse">
                    <div className="h-4 bg-white/5 rounded w-1/3 mb-3" />
                    <div className="h-5 bg-white/5 rounded w-2/3 mb-2" />
                    <div className="h-4 bg-white/5 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : rooms.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-12 text-center"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gs-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-1">Henuz aktif oda yok</h3>
                <p className="text-sm text-gs-text-muted">
                  {session?.user
                    ? "Ilk odayi sen olustur!"
                    : "Oda olusturmak icin giris yap"}
                </p>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-4"
              >
                {rooms.map((room, i) => (
                  <motion.div
                    key={room.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <RoomCard room={room} />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1"
          >
            <div className="glass-card p-5 sticky top-24">
              <MatchCalendar />
            </div>
          </motion.div>
        </div>
      </main>

      <CreateRoomModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={fetchRooms}
      />
    </div>
  );
}
