import { loadConfig } from "./config";
import { connectDatabase } from "./config/database";
import {
  connectToRedis,
  disconnectRedis,
  initializeRedis,
} from "./config/redis";
import { logger, initializeLogger } from "./utils/logger";
import app from "./app";

import { initSocket } from "./socket";
import http from "http";

async function StartServer(): Promise<void> {
  try {
    const config = await loadConfig();
    initializeLogger(config);
    initializeRedis(config);
    logger.info("🚀 Starting server...");
    logger.info(`🌐 Port: ${config.port}`);

    const server = http.createServer(app);

    await initSocket(server);

    server.listen(config.port, () => {
      logger.info(`🌟 Server running on port ${config.port} in  mode`);
      logger.info(`🔗 Health check: http://localhost:${config.port}/health`);
    });

    logger.info("🎉 Server startup completed successfully");

    const serviceConnections = await Promise.allSettled([
      Promise.race([
        connectDatabase(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("Database connection timeout")),
            15000
          )
        ),
      ]),
      Promise.race([
        connectToRedis(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Redis connection timeout")), 10000)
        ),
      ]),
    ]);

    // Graceful shutdown handler
    const gracefulShutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} received, shutting down gracefully...`);

      server.close(async () => {
        logger.info("HTTP server closed");
        await Promise.allSettled([disconnectRedis()]);
        logger.info("All connections closed. Process terminated");
        process.exit(0);
      });

      // Force shutdown after 30 seconds
      setTimeout(() => {
        logger.error(
          "Could not close connections in time, forcefully shutting down"
        );
        process.exit(1);
      }, 30000);
    };
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("❌ FATAL: Failed to start server:", errorMessage);
    if (error instanceof Error && error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  }
}

process.on("uncaughtException", (error: Error) => {
  console.error("❌ Uncaught Exception:", error);
  console.error(error.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason: unknown, promise: Promise<any>) => {
  console.error("❌ Unhandled Rejection at:", promise);
  console.error("Reason:", reason);
  process.exit(1);
});

StartServer();
