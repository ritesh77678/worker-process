import { Redis } from "ioredis";

export const redis = new Redis({
  host: "localhost",
  port: Number(process.env.REDIS_PORT) || 6379,
  // password: process.env.REDIS_PASSWORD!,
  password: "redispassword",
  db: Number(process.env.REDIS_DB) || 0,
});