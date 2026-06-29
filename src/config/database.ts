import mongoose from "mongoose";
import { config } from "./index";
import { logger } from "../utils/logger";

export const connectDatabase = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(config.mongnouri);

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    logger.info(`Database: ${conn.connection.name}`);
  } catch (error) {
    logger.error("Database connection error:", error);
    throw error; // Let server.ts handle it
  }
};

// Connection event handlers
mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB disconnected");
});

mongoose.connection.on("error", (error) => {
  logger.error("MongoDB error:", error);
});

mongoose.connection.on("reconnected", () => {
  logger.info("MongoDB reconnected");
});

// Graceful shutdown
export const disconnectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    logger.info("MongoDB connection closed");
  } catch (error) {
    logger.error("Error closing MongoDB connection:", error);
  }
};
