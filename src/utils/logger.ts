import winston from "winston";
import fs from "fs";
import path from "path";
import type { Config } from "../config";
let loggerInstance: winston.Logger | null = null;

export function initializeLogger(config: Config): winston.Logger {
  if (loggerInstance) {
    return loggerInstance; // Already initialized
  }

  // Ensure logs directory exists for file transports
  const logsDir = path.resolve(process.cwd(), "logs");
  try {
    fs.mkdirSync(logsDir, { recursive: true });
  } catch {
    // ignore
  }

  const fileFormat = winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  );

  const consoleFormat = winston.format.combine(
    winston.format.colorize({ all: true }),
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
      const metaStr = Object.keys(meta).length
        ? ` ${JSON.stringify(meta)}`
        : "";
      return stack
        ? `${level}: ${message}\n${stack}`
        : ` ${level}: ${message}${metaStr}`;
    })
  );

  loggerInstance = winston.createLogger({
    level: config.isproduction ? "info" : "debug",
    defaultMeta: { service: "backend-api" },
    transports: [
      // Console transport for immediate local visibility
      new winston.transports.Console({
        format: consoleFormat,
        level: config.isproduction ? "info" : "debug",
      }),
      // File transports for persistence/auditing
      new winston.transports.File({
        filename: path.join(logsDir, "error.log"),
        level: "error",
        format: fileFormat,
      }),
      new winston.transports.File({
        filename: path.join(logsDir, "combined.log"),
        format: fileFormat,
      }),
    ],
  });

  return loggerInstance;
}

export const logger = new Proxy({} as winston.Logger, {
  get(_, prop) {
    if (!loggerInstance) {
      // Fallback to console during bootstrap phase
      if (prop === "error") return console.error;
      if (prop === "warn") return console.warn;
      if (prop === "info") return console.log;
      if (prop === "debug") return console.log;

      throw new Error(
        "❌ Logger not initialized! Call initializeLogger(config) in server.ts first"
      );
    }
    return (loggerInstance as any)[prop];
  },
}) as winston.Logger;
