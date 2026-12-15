import cors from "cors";
import express from "express";
import { createErrorHandler, notFoundHandler } from "./middleware/error.middleware.js";
import { createSecurityMiddleware } from "./middleware/security.middleware.js";
import { createHealthRouter } from "./routes/health.routes.js";
import { createCorsOptions } from "./utils/cors.js";

/**
 * Create and configure the Express application instance.
 *
 * @param {{
 *   nodeEnv: string,
 *   corsOrigins: string[],
 *   corsCredentials: boolean,
 *   isProduction: boolean
 * }} config Validated runtime configuration.
 * @param {{ getDbState?: () => number }} [dependencies] Optional test dependency overrides.
 * @returns {import("express").Express} Configured Express application.
 */
export const createApp = (config, dependencies = {}) => {
  const app = express();

  app.disable("x-powered-by");

  app.use(createSecurityMiddleware({ isProduction: config.isProduction }));
  app.use(
    cors(
      createCorsOptions({
        allowedOrigins: config.corsOrigins,
        credentials: config.corsCredentials,
      })
    )
  );
  app.use(express.json({ limit: "100kb" }));

  app.get("/", (_req, res) => {
    res.status(200).json({
      success: true,
      service: "boardlink-api",
      message: "BoardLink Express API skeleton is running",
    });
  });

  app.use(
    "/api/health",
    createHealthRouter({
      envName: config.nodeEnv,
      getDbState: dependencies.getDbState,
    })
  );

  app.use(notFoundHandler);
  app.use(createErrorHandler({ isProduction: config.isProduction }));

  return app;
};
