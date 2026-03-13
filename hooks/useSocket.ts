"use client";

import { useEffect, useRef } from "react";
import { Socket } from "socket.io-client";
import { getSocket, disconnectSocket } from "@/lib/socket";

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = getSocket();

    return () => {
      // Don't disconnect on unmount - let it persist
    };
  }, []);

  return {
    socket: socketRef.current,
    disconnect: disconnectSocket,
  };
}
