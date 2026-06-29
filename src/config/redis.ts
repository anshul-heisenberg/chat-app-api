import { createClient, RedisClientType } from "redis";
import { logger } from "../utils/logger";
import { Config } from "./index";

let redisClient: RedisClientType | null = null;
let isInitialized = false;

export function initializeRedis(config: Config): void {
  if (isInitialized) return;

  if (!config.redis?.url || config.redis.url.trim() === "") {
    logger.info("⚠️ Redis URL not configured, skipping Redis initialization");
    return;
  }

  // ✅ ASSIGN TO GLOBAL VARIABLE (NO shadowing)
  redisClient = createClient({
    url: config.redis.url,
    socket: {
      connectTimeout: 10000,
    },
  });

  redisClient.on("connect", () => {
    logger.info("🔌 Redis connecting...");
  });

  redisClient.on("ready", () => {
    logger.info("✅ Redis ready");
  });

  redisClient.on("error", (err) => {
    logger.error("❌ Redis error:", err);
  });

  redisClient.on("end", () => {
    logger.warn("Redis connection closed");
  });

  isInitialized = true;
  logger.info("✅ Redis client initialized");
}

export const connectToRedis = async (): Promise<void> => {
  if (!isInitialized || !redisClient) {
    throw new Error("Redis not initialized. Call initializeRedis() first.");
  }

  if (redisClient.isOpen) {
    logger.info("Redis already connected");
    return;
  }

  try {
    await Promise.race([
      redisClient.connect(),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Redis connection timeout after 10s")),
          10000,
        ),
      ),
    ]);

    logger.info("🚀 Redis connection established");
  } catch (err) {
    logger.error("❌ Failed to connect to Redis:", err);
    throw err;
  }
};

export const isRedisAvailable = (): boolean => {
  return !!redisClient && redisClient.isOpen;
};

export const disconnectRedis = async (): Promise<void> => {
  if (!redisClient) return;

  try {
    if (redisClient.isOpen) {
      await redisClient.quit();
      logger.info("Redis disconnected cleanly");
    }
  } catch (err) {
    logger.error("Error disconnecting Redis:", err);
  }
};

export { redisClient };
