import mongoose from "mongoose";
import { sanitizeLogValue } from "../utils/parse.js";

/**
 * Map a Mongoose connection readyState code to a readable status label.
 *
 * @param {number} readyState Mongoose connection readyState.
 * @returns {"disconnected" | "connected" | "connecting" | "disconnecting" | "unknown"} Status string.
 */
export const getDbReadyStateLabel = (readyState) => {
  switch (readyState) {
    case 0:
      return "disconnected";
    case 1:
      return "connected";
    case 2:
      return "connecting";
    case 3:
      return "disconnecting";
    default:
      return "unknown";
  }
};

/**
 * Connect to MongoDB using Mongoose with explicit timeout defaults.
 *
 * @param {string} mongoUri Validated MongoDB connection URI.
 * @param {import("mongoose").ConnectOptions} [options] Optional Mongoose connection overrides.
 * @returns {Promise<import("mongoose").Connection>} Active Mongoose connection.
 */
export const connectDB = async (mongoUri, options = {}) => {
  if (!mongoUri) {
    throw new Error("Cannot connect to MongoDB: MONGO_URI is missing");
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
    ...options,
  });

  console.info(`MongoDB connected: ${sanitizeLogValue(conn.connection.host)}`);
  return conn.connection;
};

/**
 * Gracefully close the active MongoDB connection if open.
 *
 * @returns {Promise<void>}
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
