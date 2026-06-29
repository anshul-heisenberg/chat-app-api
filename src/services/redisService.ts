import { resolve } from "path";
import { connectToRedis, redisClient } from "../config/redis";
import { logger } from "../utils/logger";
import { RedisClientType } from "redis";

export class RedisService {
  private static client: RedisClientType;
  private static isConnected(): boolean {
    return redisClient !== null && redisClient.isOpen;
  }
  static async set(
    key: string,
    value: string,
    expiresIn?: number
  ): Promise<void> {
    if (!this.isConnected()) {
      logger.warn("Redis not connected, skipping GET operation");
      return;
    }
    try {
      if (expiresIn) {
        await redisClient?.setEx(key, expiresIn, value);
      } else {
        await redisClient?.set(key, value);
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis SET error:", errorMessage);
      return;
    }
  }
  static async get(key: string): Promise<string | null> {
    try {
      if (!this.isConnected()) {
        logger.warn("Redis is not connected");
        return null;
      }
      return await redisClient!.get(key);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis GET error:", errorMessage);

      return null;
    }
  }
  static async del(key: string): Promise<void> {
    try {
      if (!this.isConnected()) {
        logger.warn("Redis is not connected");
        return;
      }
      await redisClient?.del(key);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis DELETE error:", errorMessage);
    }
  }
  static async exists(key: string): Promise<boolean> {
    try {
      if (!this.isConnected()) {
        logger.warn("Redis is not connected");
        return false;
      }
      const result = await redisClient?.exists(key);
      return result === 1;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis EXISTS error:", errorMessage);
      return false;
    }
  }
  static async setHash(
    key: string,
    field: string,
    value: string
  ): Promise<void> {
    try {
      if (!this.isConnected()) {
        logger.warn("redis is not connected ");
        return;
      }
      await redisClient?.hSet(key, field, value);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis HSET error:", errorMessage);
    }
  }
  static async getHash(
    key: string,
    field: string
  ): Promise<string | undefined> {
    try {
      if (!this.isConnected()) {
        logger.warn("redis is not connnected");
        return undefined;
      }
      return await redisClient!.hGet(key, field);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis HSET error:", errorMessage);
      return undefined;
    }
  }
  static async getAllHash(key: string): Promise<Record<string, string>> {
    try {
      if (!this.isConnected()) {
        logger.warn("Redis not connected, skipping HGETALL operation");
        return {};
      }

      return await redisClient!.hGetAll(key);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis HGETALL error:", errorMessage);

      return {};
    }
  }
  static async expire(key: string, seconds: number): Promise<void> {
    try {
      if (!this.isConnected()) {
        logger.warn("Redis not connected, skipping EXPIRE operation");
        return;
      }

      await redisClient!.expire(key, seconds);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      logger.error("Redis EXPIRE error:", errorMessage);
    }
  }
  static async getClient(): Promise<RedisClientType> {
    if (!this.isConnected()) {
      await connectToRedis();
    }
    if (!redisClient) {
      throw new Error("Redis client is not available");
    }
    return redisClient;
  }

  static async getSubscriber(): Promise<RedisClientType> {
    const client = await this.getClient();
    return client.duplicate();
  }
}
