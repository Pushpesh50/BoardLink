import { Router } from "express";
import mongoose from "mongoose";
import { getDbReadyStateLabel } from "../config/db.js";

/**
 * Create the health check router exposing API and database status.
 *
 * @param {{
 *   envName?: string,
 *   getDbState?: () => number
 * }} [options] Health router dependencies.
 * @returns {import("express").Router} Configured Express router.
 */
export const createHealthRouter = ({
  envName = "development",
  getDbState = () => mongoose.connection.readyState,
} = {}) => {
  const router = Router();

  router.get("/", (req, res) => {
    const dbStatus = getDbReadyStateLabel(getDbState());
    const strict = req.query.strict === "true";
    const isHealthy = !strict || dbStatus === "connected";

    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      status: isHealthy ? "ok" : "degraded",
      service: "boardlink-api",
      environment: envName,
      database: {
        status: dbStatus,
      },
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
};
