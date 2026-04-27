import http from "http";
import { Server as SocketIOServer } from "socket.io";
import jwt from "jsonwebtoken";
import app from "./app";
import config from "./app/config";
import { prisma } from "./app/shared/prisma";
import { JwtPayload } from "./app/types";

const server = http.createServer(app);

// ─── Socket.IO Setup ──────────────────────────────────────────────
const io = new SocketIOServer(server, {
  cors: {
    origin: config.frontend_url,
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingTimeout: 60000,
});

// Track online users: userId → socketId
const onlineUsers = new Map<string, string>();

// ── Auth middleware for socket connections ─────────────────────────
io.use((socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.split(" ")[1];

    if (!token) return next(new Error("Unauthorized: no token"));

    const decoded = jwt.verify(token, config.jwt.access_secret) as JwtPayload;
    (socket as any).user = decoded;
    next();
  } catch {
    next(new Error("Unauthorized: invalid token"));
  }
});

// ── Connection handler ─────────────────────────────────────────────
io.on("connection", (socket) => {
  const user = (socket as any).user as JwtPayload;
  console.log(`🟢 Socket connected: ${user.id} (${socket.id})`);

  // Register user as online
  onlineUsers.set(user.id, socket.id);

  // Broadcast online status
  socket.broadcast.emit("user:online", { userId: user.id });

  // ── Join a conversation room ─────────────────────────────────────
  socket.on("conversation:join", async (conversationId: string) => {
    try {
      // Verify the user belongs to this conversation
      const conv = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          users: { some: { id: user.id } },
        },
      });
      if (!conv) {
        socket.emit("error", { message: "Access denied to this conversation." });
        return;
      }
      socket.join(`conv:${conversationId}`);
      socket.emit("conversation:joined", { conversationId });
    } catch (err) {
      socket.emit("error", { message: "Could not join conversation." });
    }
  });

  // ── Leave a conversation room ────────────────────────────────────
  socket.on("conversation:leave", (conversationId: string) => {
    socket.leave(`conv:${conversationId}`);
  });

  // ── Send a message ───────────────────────────────────────────────
  socket.on(
    "message:send",
    async (data: { conversationId: string; text: string }) => {
      try {
        const { conversationId, text } = data;

        if (!text?.trim()) return;

        // Verify membership
        const conv = await prisma.conversation.findFirst({
          where: {
            id: conversationId,
            users: { some: { id: user.id } },
          },
        });
        if (!conv) {
          socket.emit("error", { message: "Access denied." });
          return;
        }

        // Persist message
        const message = await prisma.message.create({
          data: {
            conversationId,
            senderId: user.id,
            text: text.trim(),
          },
          include: {
            sender: { select: { id: true, name: true, avatar: true } },
          },
        });

        // Bump conversation updatedAt
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });

        // Emit to all in the room (including sender for confirmation)
        io.to(`conv:${conversationId}`).emit("message:new", message);

        // Emit unread notification to the OTHER user if they're online
        // but NOT in this conversation room
        const allSockets = await io.in(`conv:${conversationId}`).fetchSockets();
        const roomSocketIds = new Set(allSockets.map((s) => s.id));

        // Find the other participant(s)
        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: { users: { select: { id: true } } },
        });

        conversation?.users.forEach((u) => {
          if (u.id !== user.id) {
            const otherSocketId = onlineUsers.get(u.id);
            if (otherSocketId && !roomSocketIds.has(otherSocketId)) {
              io.to(otherSocketId).emit("notification:message", {
                conversationId,
                senderId: user.id,
                senderName: message.sender.name,
                preview: text.trim().substring(0, 60),
              });
            }
          }
        });
      } catch (err) {
        socket.emit("error", { message: "Failed to send message." });
      }
    }
  );

  // ── Typing indicator ─────────────────────────────────────────────
  socket.on("typing:start", (conversationId: string) => {
    socket.to(`conv:${conversationId}`).emit("typing:start", {
      userId: user.id,
      conversationId,
    });
  });

  socket.on("typing:stop", (conversationId: string) => {
    socket.to(`conv:${conversationId}`).emit("typing:stop", {
      userId: user.id,
      conversationId,
    });
  });

  // ── Mark messages as read ────────────────────────────────────────
  socket.on("messages:read", async (conversationId: string) => {
    try {
      await prisma.message.updateMany({
        where: {
          conversationId,
          senderId: { not: user.id },
          isRead: false,
        },
        data: { isRead: true },
      });

      socket.to(`conv:${conversationId}`).emit("messages:read", {
        conversationId,
        readBy: user.id,
      });
    } catch {
      // Silently ignore read receipt errors
    }
  });

  // ── Disconnect ───────────────────────────────────────────────────
  socket.on("disconnect", () => {
    onlineUsers.delete(user.id);
    socket.broadcast.emit("user:offline", { userId: user.id });
    console.log(`🔴 Socket disconnected: ${user.id}`);
  });
});

// ─── Start Server ─────────────────────────────────────────────────
const PORT = config.port;

async function bootstrap() {
  try {
    await prisma.$connect();
    console.log("✅ Database connected.");

    server.listen(PORT, () => {
      console.log(`🚀 Basha Vara server running on port ${PORT}`);
      console.log(`📡 Socket.IO ready for real-time messaging`);
      console.log(`🌍 Environment: ${config.node_env}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
});

bootstrap();

export { io };
