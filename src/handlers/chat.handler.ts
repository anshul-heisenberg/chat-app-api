import { Server, Socket } from "socket.io";
import { logger } from "../utils/logger";
import { MessageModel } from "../models/message";

export const registerChatHandlers = async (io: Server, socket: Socket) => {
  socket.on(
    "personalMessage",
    async ({ to, messages, senderName, senderAvatar }) => {
      try {
        if (!to || typeof to !== "string" || to.trim() === "") {
          logger.warn(`Invalid recipient ID from ${socket.id}`);
          socket.emit("error", { message: "Invalid recipient ID" });
          return;
        }

        if (!messages) {
          logger.warn(`Invalid messages from ${socket.id}`);
          socket.emit("error", { message: "Invalid messages" });
          return;
        }

        const senderId = socket.data.userId;
        if (!senderId) {
          logger.warn(`Sender not properly joined from ${socket.id}`);
          socket.emit("error", { message: "You must join first" });
          return;
        }

        const message = await MessageModel.create({
          senderId,
          receiverId: to,
          content: messages,
          status: "sent",
        });

        // Send to recipient's room (the recipient joined with their userId)
        io.to(to).emit("receiveMessage", {
          from: senderId,
          messages,
          senderName,
          senderAvatar,
        });

        socket.emit("messageSent", {
          to,
          messages,
          timestamp: new Date().toISOString(),
        });

        logger.info(`Message successfully sent from ${senderId} to ${to}`);
      } catch (error) {
        logger.error("Error in personalMessage handler:", error);
        socket.emit("error", { message: "Failed to send message" });
      }
    },
  );

  // Handle group/room messages
  socket.on("joinRoom", ({ roomId }) => {
    try {
      if (!roomId || typeof roomId !== "string" || roomId.trim() === "") {
        logger.warn(`Invalid room ID from ${socket.id}`);
        socket.emit("error", { message: "Invalid room ID" });
        return;
      }

      socket.join(roomId);
      logger.info(`User ${socket.data.userId} joined room: ${roomId}`);

      // Notify other users in the room
      socket.to(roomId).emit("userJoined", {
        userId: socket.data.userId,
        username: socket.data.username || socket.data.userId,
        timestamp: new Date().toISOString(),
      });

      // Confirm to the user they joined
      socket.emit("roomJoined", { roomId });
    } catch (error) {
      logger.error(`Error joining room:`, error);
      socket.emit("error", { message: "Failed to join room" });
    }
  });

  socket.on("sendMessage", ({ roomId, message }) => {
    try {
      if (!roomId || typeof roomId !== "string" || roomId.trim() === "") {
        logger.warn(`Invalid room ID from ${socket.id}`);
        socket.emit("error", { message: "Invalid room ID" });
        return;
      }

      if (!message || typeof message !== "string" || message.trim() === "") {
        logger.warn(`Invalid message from ${socket.id}`);
        socket.emit("error", { message: "Invalid message content" });
        return;
      }

      // Check if user is in the room
      if (!socket.rooms.has(roomId)) {
        logger.warn(
          `User ${socket.id} tried to send message to room ${roomId} without joining`,
        );
        socket.emit("error", { message: "You must join the room first" });
        return;
      }

      const messageData = {
        userId: socket.data.userId,
        username: socket.data.username || socket.data.userId,
        message: message.trim(),
        timestamp: new Date().toISOString(),
      };

      // Broadcast to all users in room including sender
      io.to(roomId).emit("messageReceived", messageData);

      logger.info(`Message sent in room ${roomId} by ${socket.data.userId}`);
    } catch (error) {
      logger.error(`Error sending message:`, error);
      socket.emit("error", { message: "Failed to send message" });
    }
  });

  socket.on("leaveRoom", (roomId: string) => {
    try {
      if (!roomId || typeof roomId !== "string") {
        return;
      }

      socket.leave(roomId);
      logger.info(`User ${socket.data.userId} left room: ${roomId}`);

      socket.to(roomId).emit("userLeft", {
        userId: socket.data.userId,
        username: socket.data.username || socket.data.userId,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logger.error(`Error leaving room:`, error);
    }
  });

  socket.on("disconnect", () => {
    logger.info(`User ${socket.data.userId} disconnected from all rooms`);
    // The socket automatically leaves all rooms on disconnect
  });
};
