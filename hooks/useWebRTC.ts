"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Socket } from "socket.io-client";

interface Peer {
  socketId: string;
  userId: string;
  name: string;
  image: string;
  isMuted: boolean;
  connection: RTCPeerConnection;
  stream?: MediaStream;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function useWebRTC(
  socket: Socket | null,
  roomId: string,
  user: { id: string; name: string; image: string } | null
) {
  const [peers, setPeers] = useState<Map<string, Peer>>(new Map());
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [speakingPeers, setSpeakingPeers] = useState<Set<string>>(new Set());
  const peersRef = useRef<Map<string, Peer>>(new Map());
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analysersRef = useRef<Map<string, AnalyserNode>>(new Map());

  const createPeerConnection = useCallback(
    (targetSocketId: string, targetUser: { userId: string; name: string; image: string }) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);

      // Add local stream tracks
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && socket) {
          socket.emit("ice-candidate", {
            to: targetSocketId,
            candidate: event.candidate,
          });
        }
      };

      // Handle remote stream
      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        const peer = peersRef.current.get(targetSocketId);
        if (peer) {
          peer.stream = remoteStream;
          peersRef.current.set(targetSocketId, peer);
          setPeers(new Map(peersRef.current));

          // Set up audio analysis for speaking detection
          setupAudioAnalyser(targetSocketId, remoteStream);
        }
      };

      const peer: Peer = {
        socketId: targetSocketId,
        userId: targetUser.userId,
        name: targetUser.name,
        image: targetUser.image,
        isMuted: false,
        connection: pc,
      };

      peersRef.current.set(targetSocketId, peer);
      setPeers(new Map(peersRef.current));

      return pc;
    },
    [socket]
  );

  const setupAudioAnalyser = useCallback((socketId: string, stream: MediaStream) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContext();
    }

    const source = audioContextRef.current.createMediaStreamSource(stream);
    const analyser = audioContextRef.current.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    analysersRef.current.set(socketId, analyser);
  }, []);

  // Speaking detection loop
  useEffect(() => {
    const interval = setInterval(() => {
      const speaking = new Set<string>();
      analysersRef.current.forEach((analyser, socketId) => {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        if (average > 15) {
          speaking.add(socketId);
        }
      });
      setSpeakingPeers(speaking);
    }, 200);

    return () => clearInterval(interval);
  }, []);

  // Initialize microphone
  const initMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStreamRef.current = stream;
      setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error("Microphone access denied:", err);
      return null;
    }
  }, []);

  // Toggle mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
        if (socket) {
          socket.emit("toggle-mute", { roomId, isMuted: !audioTrack.enabled });
        }
      }
    }
  }, [socket, roomId]);

  // Socket event handlers
  useEffect(() => {
    if (!socket || !user) return;

    const handleExistingUsers = async (users: Array<{ socketId: string; userId: string; name: string; image: string }>) => {
      for (const existingUser of users) {
        const pc = createPeerConnection(existingUser.socketId, existingUser);

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit("offer", { to: existingUser.socketId, offer });
      }
    };

    const handleUserJoined = (joinedUser: { socketId: string; userId: string; name: string; image: string }) => {
      createPeerConnection(joinedUser.socketId, joinedUser);
    };

    const handleOffer = async ({ from, offer }: { from: string; offer: RTCSessionDescriptionInit }) => {
      let peer = peersRef.current.get(from);
      let pc: RTCPeerConnection;

      if (!peer) {
        pc = createPeerConnection(from, { userId: "", name: "User", image: "" });
      } else {
        pc = peer.connection;
      }

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("answer", { to: from, answer });
    };

    const handleAnswer = async ({ from, answer }: { from: string; answer: RTCSessionDescriptionInit }) => {
      const peer = peersRef.current.get(from);
      if (peer) {
        await peer.connection.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    const handleIceCandidate = async ({ from, candidate }: { from: string; candidate: RTCIceCandidateInit }) => {
      const peer = peersRef.current.get(from);
      if (peer) {
        await peer.connection.addIceCandidate(new RTCIceCandidate(candidate));
      }
    };

    const handleUserLeft = ({ socketId }: { socketId: string }) => {
      const peer = peersRef.current.get(socketId);
      if (peer) {
        peer.connection.close();
        peersRef.current.delete(socketId);
        analysersRef.current.delete(socketId);
        setPeers(new Map(peersRef.current));
      }
    };

    const handleUserMuted = ({ socketId, isMuted }: { socketId: string; isMuted: boolean }) => {
      const peer = peersRef.current.get(socketId);
      if (peer) {
        peer.isMuted = isMuted;
        peersRef.current.set(socketId, peer);
        setPeers(new Map(peersRef.current));
      }
    };

    socket.on("existing-users", handleExistingUsers);
    socket.on("user-joined", handleUserJoined);
    socket.on("offer", handleOffer);
    socket.on("answer", handleAnswer);
    socket.on("ice-candidate", handleIceCandidate);
    socket.on("user-left", handleUserLeft);
    socket.on("user-muted", handleUserMuted);

    return () => {
      socket.off("existing-users", handleExistingUsers);
      socket.off("user-joined", handleUserJoined);
      socket.off("offer", handleOffer);
      socket.off("answer", handleAnswer);
      socket.off("ice-candidate", handleIceCandidate);
      socket.off("user-left", handleUserLeft);
      socket.off("user-muted", handleUserMuted);
    };
  }, [socket, user, createPeerConnection]);

  // Cleanup
  const cleanup = useCallback(() => {
    peersRef.current.forEach((peer) => peer.connection.close());
    peersRef.current.clear();
    analysersRef.current.clear();
    setPeers(new Map());

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, []);

  return {
    peers,
    localStream,
    isMuted,
    speakingPeers,
    initMicrophone,
    toggleMute,
    cleanup,
  };
}
