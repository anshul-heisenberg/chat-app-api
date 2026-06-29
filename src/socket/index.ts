import { Server, Socket } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Server as HttpServer } from "http";
import { RedisService } from "../services/redisService";
import { registerChatHandlers } from "../handlers/chat.handler";
import { authenticateSocket } from "../middleware/auth.middleware";
import {
  ClientToServerEvents,
  ServerToClientEvents,
} from "../types/socket/types";
import { config } from "../config";
import { logger } from "../utils/logger";

export const initSocket = async (server: HttpServer) => {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
    cors: {
      origin: config.clientUrl || "http://localhost:5173",
      credentials: true,
    },
  });

  try {
    const pubClient = await RedisService.getClient();
    const subClient = await RedisService.getSubscriber();

    io.adapter(createAdapter(pubClient, subClient));
    logger.info("✅ Socket.IO Redis adapter configured");
  } catch (error) {
    logger.error("Failed to setup Redis adapter for Socket.IO:", error);
    // Continue without Redis adapter - Socket.IO will work in single-server mode
  }

  io.use(authenticateSocket);

  io.on(
    "connection",
    (socket: Socket<ClientToServerEvents, ServerToClientEvents>) => {
      logger.info(`Client connected: ${socket.id}`);

      // intial join
      socket.on("join", ({ userId }) => {
        logger.info(`User ${userId} joined with socket: ${socket.id}`);

        socket.data.userId = userId;

        socket.join(userId);

        socket.emit("notification", {
          type: "connected",
          message: "Successfully connected to server",
        });
      });

      registerChatHandlers(io, socket);

      socket.on("disconnect", (reason) => {
        logger.info(`Client disconnected: ${socket.id}, reason: ${reason}`);
      });
    },
  );

  return io;
};
