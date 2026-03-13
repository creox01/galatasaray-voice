"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateRoomModal({ isOpen, onClose, onCreated }: CreateRoomModalProps) {
  const [name, setName] = useState("");
  const [matchInfo, setMatchInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), matchInfo: matchInfo.trim() || null }),
      });

      if (res.ok) {
        setName("");
        setMatchInfo("");
        onCreated();
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md"
          >
            <div className="glass-card p-6 mx-4">
              <h2 className="text-xl font-bold text-white mb-1">Yeni Oda Olustur</h2>
              <p className="text-sm text-gs-text-muted mb-5">
                Arkadaslarini davet edip birlikte mac izle
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm text-gs-text-muted mb-1.5">
                    Oda Adi
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="orn: Sampiyonlar Ligi Gecesi"
                    className="w-full px-4 py-3 rounded-xl text-white placeholder-gs-text-muted text-sm outline-none transition-all focus:ring-2 focus:ring-gs-yellow/30"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-sm text-gs-text-muted mb-1.5">
                    Mac Bilgisi (opsiyonel)
                  </label>
                  <input
                    type="text"
                    value={matchInfo}
                    onChange={(e) => setMatchInfo(e.target.value)}
                    placeholder="orn: Galatasaray vs Barcelona - 21:00"
                    className="w-full px-4 py-3 rounded-xl text-white placeholder-gs-text-muted text-sm outline-none transition-all focus:ring-2 focus:ring-gs-yellow/30"
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.08)",
                    }}
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 rounded-xl text-sm text-gs-text-muted hover:text-white transition-colors"
                    style={{ background: "rgba(255,255,255,0.05)" }}
                  >
                    Vazgec
                  </button>
                  <button
                    type="submit"
                    disabled={!name.trim() || loading}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold text-white gs-gradient transition-all hover:opacity-90 disabled:opacity-40"
                  >
                    {loading ? "Olusturuluyor..." : "Oda Olustur"}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
