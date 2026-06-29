import dotenv from "dotenv";

export interface Config {
  mongnouri: string;
  isproduction: boolean;
  port: string;
  redis: {
    host: string;
    port: string;
    pass: string;
    url: string;
  };
  jwtsecret: string;
  clientUrl: string;
  cors: {
    origin: string[];
  };
}

dotenv.config();

let configCache: Config | null = null;

export const loadConfig = async () => {
  if (configCache) {
    return configCache;
  }
  console.log("═══════════════════════════════════════════════════");
  console.log("🚀 WhatTube configration loader");
  console.log("═══════════════════════════════════════════════════");

  const config: Config = {
    port: process.env.PORT || "3010",
    isproduction: false,
    mongnouri: process.env.MONGODB || "",
    redis: {
      host: process.env.HOST || "",
      port: process.env.REDIS_PORT || "14289",
      pass: process.env.PASS || "",
      url: process.env.REDIS_URL || "",
    },
    jwtsecret: process.env.JWT_SECRET || "amold",
    clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
    cors: {
      origin: process.env.CORS_ORIGINS
        ? process.env.CORS_ORIGINS.split(",")
        : ["http://localhost:3000"],
    },
  };
  configCache = config;
  return config;
};

export const config = new Proxy({} as Config, {
  get(_, prop) {
    if (!configCache) {
      throw new Error(
        "❌ Configuration not loaded! Call await loadConfig() in server.ts before using config",
      );
    }
    return (configCache as any)[prop];
  },
});
