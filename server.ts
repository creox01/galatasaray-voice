import { createServer } from "http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const hostname = dev ? "localhost" : "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

interface RoomUser {
  socketId: string;
  userId: string;
  name: string;
  image: string;
  isMuted: boolean;
}

const rooms = new Map<string, Map<string, RoomUser>>();

app.prepare().then(() => {
  const httpServer = createServer(handler);

  const io = new SocketIOServer(httpServer, {
    path: "/api/socketio",
    addTrailingSlash: false,
    cors: { origin: "*" },
  });

  io.on("connection", (socket) => {
    console.log(`Connected: ${socket.id}`);

    socket.on("join-room", ({ roomId, user }: { roomId: string; user: { id: string; name: string; image: string } }) => {
      socket.join(roomId);

      if (!rooms.has(roomId)) {
        rooms.set(roomId, new Map());
      }

      const roomUsers = rooms.get(roomId)!;
      roomUsers.set(socket.id, {
        socketId: socket.id,
        userId: user.id,
        name: user.name,
        image: user.image,
        isMuted: false,
      });

      // Notify existing users about new user
      socket.to(roomId).emit("user-joined", {
        socketId: socket.id,
        userId: user.id,
        name: user.name,
        image: user.image,
      });

      // Send existing users to the new user
      const existingUsers = Array.from(roomUsers.values()).filter(
        (u) => u.socketId !== socket.id
      );
      socket.emit("existing-users", existingUsers);

      // Broadcast updated participant count
      io.to(roomId).emit("participants-update", roomUsers.size);
    });

    // WebRTC Signaling
    socket.on("offer", ({ to, offer }: { to: string; offer: RTCSessionDescriptionInit }) => {
      socket.to(to).emit("offer", { from: socket.id, offer });
    });

    socket.on("answer", ({ to, answer }: { to: string; answer: RTCSessionDescriptionInit }) => {
      socket.to(to).emit("answer", { from: socket.id, answer });
    });

    socket.on("ice-candidate", ({ to, candidate }: { to: string; candidate: RTCIceCandidateInit }) => {
      socket.to(to).emit("ice-candidate", { from: socket.id, candidate });
    });

    // Mute/unmute
    socket.on("toggle-mute", ({ roomId, isMuted }: { roomId: string; isMuted: boolean }) => {
      const roomUsers = rooms.get(roomId);
      if (roomUsers) {
        const user = roomUsers.get(socket.id);
        if (user) {
          user.isMuted = isMuted;
          socket.to(roomId).emit("user-muted", { socketId: socket.id, isMuted });
        }
      }
    });

    // Text chat
    socket.on("chat-message", ({ roomId, message }: { roomId: string; message: { id: string; content: string; userName: string; userImage: string; timestamp: number } }) => {
      io.to(roomId).emit("chat-message", message);
    });

    // Emoji reactions
    socket.on("emoji-reaction", ({ roomId, emoji }: { roomId: string; emoji: { type: string; userName: string } }) => {
      io.to(roomId).emit("emoji-reaction", { ...emoji, id: `${Date.now()}-${Math.random()}` });
    });

    // Leave room
    socket.on("leave-room", ({ roomId }: { roomId: string }) => {
      handleLeaveRoom(socket, roomId, io);
    });

    socket.on("disconnect", () => {
      console.log(`Disconnected: ${socket.id}`);
      // Remove from all rooms
      rooms.forEach((roomUsers, roomId) => {
        if (roomUsers.has(socket.id)) {
          handleLeaveRoom(socket, roomId, io);
        }
      });
    });
  });

  function handleLeaveRoom(socket: import("socket.io").Socket, roomId: string, io: SocketIOServer) {
    socket.leave(roomId);
    const roomUsers = rooms.get(roomId);
    if (roomUsers) {
      roomUsers.delete(socket.id);
      socket.to(roomId).emit("user-left", { socketId: socket.id });
      io.to(roomId).emit("participants-update", roomUsers.size);

      if (roomUsers.size === 0) {
        rooms.delete(roomId);
      }
    }
  }

  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
  });
});
