import app from "./app";
import { Server } from "http";
import { config } from "@/config/config";
import database from "@/config/database";
import redisClient from "@/config/redis";
import { logger } from "@/utils/logger";

let server: Server | undefined;
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Received ${signal}; shutting down`);

  // Stop accepting requests, then close external connections.
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server!.close((error?: Error) => (error ? reject(error) : resolve()));
    });
  }
  await Promise.allSettled([database.close(), redisClient.close()]);
}

async function start(): Promise<void> {
  try {
    await database.connect();
    server = app.listen(Number(config.port), () => {
      logger.info(`Backend listening on port ${config.port}`);
    });
    for (const signal of ["SIGINT", "SIGTERM"] as const) {
      process.once(signal, () => {
        shutdown(signal).then(() => process.exit(0)).catch((error) => {
          logger.error("Shutdown failure", error);
          process.exit(1);
        });
      });
    }
  } catch (error) {
    logger.error("Backend startup failed", error);
    process.exitCode = 1;
  }
}

void start();
