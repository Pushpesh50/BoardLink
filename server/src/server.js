import { connectDB, disconnectDB } from "./config/db.js";
import { loadEnvFiles, validateEnv } from "./config/env.js";
import { createApp } from "./app.js";

loadEnvFiles();

const startServer = async () => {
  const config = validateEnv();
  await connectDB(config.mongoUri);

  const app = createApp(config);
  const server = app.listen(config.port, "0.0.0.0", () => {
    console.info(`BoardLink API running on port ${config.port} (${config.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.info(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
};

startServer().catch((error) => {
  console.error("Failed to start BoardLink API:", error.message);
  process.exit(1);
});
