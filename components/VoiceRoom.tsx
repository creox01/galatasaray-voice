"use client";

import { useEffect, useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useSocket } from "@/hooks/useSocket";
import { useWebRTC } from "@/hooks/useWebRTC";
import ParticipantCircle from "./ParticipantCircle";
import AudioControls from "./AudioControls";
import EmojiReactions from "./EmojiReactions";
import TextChat from "./TextChat";

interface VoiceRoomProps {
  roomId: string;
  roomName: string;
  matchInfo: string | null;
  user: {
    id: string;
    name: string;
    image: string;
  };
}

export default function VoiceRoom({ roomId, roomName, matchInfo, user }: VoiceRoomProps) {
  const router = useRouter();
  const { socket } = useSocket();
  const { peers, isMuted, speakingPeers, initMicrophone, toggleMute, cleanup } = useWebRTC(socket, roomId, user);
  const [participantCount, setParticipantCount] = useState(1);
  const [joined, setJoined] = useState(false);

  const joinRoom = useCallback(async () => {
    const stream = await initMicrophone();
    if (!stream || !socket) return;

    socket.emit("join-room", { roomId, user });
    setJoined(true);
  }, [initMicrophone, socket, roomId, user]);

  useEffect(() => {
    if (!socket) return;

    const handleParticipantsUpdate = (count: number) => {
      setParticipantCount(count);
    };

    socket.on("participants-update", handleParticipantsUpdate);
    return () => { socket.off("participants-update", handleParticipantsUpdate); };
  }, [socket]);

  const leaveRoom = useCallback(() => {
    if (socket) {
      socket.emit("leave-room", { roomId });
    }
    cleanup();
    router.push("/");
  }, [socket, roomId, cleanup, router]);

  // Pre-join screen
  if (!joined) {
    return (
      <div className="min-h-screen bg-pattern flex items-center justify-center p-4">
        <div className="glass-card p-8 max-w-sm w-full text-center">
          <div className="w-16 h-16 rounded-2xl gs-gradient flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-white mb-1">{roomName}</h2>
          {matchInfo && (
            <p className="text-sm text-gs-text-muted mb-6">{matchInfo}</p>
          )}
          <p className="text-xs text-gs-text-muted mb-6">
            Mikrofon erisimi gereklidir
          </p>
          <button
            onClick={joinRoom}
            className="w-full py-3.5 rounded-xl gs-gradient text-white font-semibold text-sm hover:opacity-90 transition-opacity"
          >
            Odaya Katil
          </button>
          <button
            onClick={() => router.push("/")}
            className="w-full py-3 mt-2 rounded-xl text-gs-text-muted text-sm hover:text-white transition-colors"
          >
            Geri Don
          </button>
        </div>
      </div>
    );
  }

  const peerList = Array.from(peers.values());

  return (
    <div className="min-h-screen bg-pattern flex flex-col">
      {/* Header */}
      <div
        className="fixed top-0 left-0 right-0 z-20 px-6 py-4 flex items-center justify-between"
        style={{
          background: "rgba(7, 7, 16, 0.85)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <div>
          <h1 className="text-lg font-bold text-white">{roomName}</h1>
          {matchInfo && (
            <p className="text-xs text-gs-text-muted">{matchInfo}</p>
          )}
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full" style={{ background: "rgba(253, 185, 19, 0.1)" }}>
          <div className="w-2 h-2 rounded-full bg-green-400 pulse-live" />
          <span className="text-sm text-gs-yellow font-medium">{participantCount}</span>
        </div>
      </div>

      {/* Participants grid */}
      <div className="flex-1 flex items-center justify-center pt-20 pb-40 px-4">
        <div className="flex flex-wrap gap-8 justify-center max-w-lg">
          {/* Local user */}
          <ParticipantCircle
            name={user.name}
            image={user.image}
            isMuted={isMuted}
            isSpeaking={false}
            isLocal
          />

          {/* Remote peers */}
          <AnimatePresence>
            {peerList.map((peer) => (
              <ParticipantCircle
                key={peer.socketId}
                name={peer.name}
                image={peer.image}
                isMuted={peer.isMuted}
                isSpeaking={speakingPeers.has(peer.socketId)}
              />
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* Emoji reactions */}
      <EmojiReactions socket={socket} roomId={roomId} userName={user.name} />

      {/* Bottom controls */}
      <div
        className="fixed bottom-0 left-0 right-0 z-20 px-6 py-5 flex items-center justify-center gap-4"
        style={{
          background: "rgba(7, 7, 16, 0.9)",
          backdropFilter: "blur(20px)",
          borderTop: "1px solid rgba(255,255,255,0.05)",
        }}
      >
        <AudioControls
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onLeave={leaveRoom}
        />
        <TextChat
          socket={socket}
          roomId={roomId}
          userName={user.name}
          userImage={user.image}
        />
      </div>
    </div>
  );
}
