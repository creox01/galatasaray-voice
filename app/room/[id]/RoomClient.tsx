"use client";

import VoiceRoom from "@/components/VoiceRoom";

interface RoomClientProps {
  roomId: string;
  roomName: string;
  matchInfo: string | null;
  user: {
    id: string;
    name: string;
    image: string;
  };
}

export default function RoomClient(props: RoomClientProps) {
  return <VoiceRoom {...props} />;
}
