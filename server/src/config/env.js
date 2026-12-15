import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { parseBoolean, parseOriginList, parsePort } from "../utils/parse.js";

const ALLOWED_NODE_ENVS = new Set(["development", "test", "production"]);
const ALLOWED_LOG_LEVELS = new Set(["error", "warn", "info", "debug"]);
const DEFAULT_DEV_CORS_ORIGIN = "http://localhost:5173";

/**
 * Load environment variables from local .env files without overriding host/container env vars.
 */
export const loadEnvFiles = () => {
  dotenv.config();
  dotenv.config({
    path: fileURLToPath(new URL("../../../.env", import.meta.url)),
  });
};

/**
 * Validate MongoDB connection URI format and scheme.
 *
 * @param {string | undefined} rawUri Raw MONGO_URI string.
 * @returns {string} Trimmed valid MongoDB URI.
 */
export const validateMongoUri = (rawUri) => {
  if (!rawUri || String(rawUri).trim() === "") {
    throw new Error("MONGO_URI is required");
  }

  const trimmed = String(rawUri).trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("MONGO_URI must be a valid mongodb:// or mongodb+srv:// URI");
  }

  if (parsed.protocol !== "mongodb:" && parsed.protocol !== "mongodb+srv:") {
    throw new Error(`MONGO_URI has unsupported protocol "${parsed.protocol}"`);
  }

  if (!parsed.hostname) {
    throw new Error("MONGO_URI must include a database host");
  }

  return trimmed;
};

/**
 * Validate and normalize application runtime configuration from environment variables.
 *
 * @param {Record<string, string | undefined>} [rawEnv=process.env] Environment variable map.
 * @returns {Readonly<{
 *   nodeEnv: string,
 *   port: number,
 *   mongoUri: string,
 *   corsOrigins: string[],
 *   corsCredentials: boolean,
 *   logLevel: string,
 *   isProduction: boolean,
 *   isDevelopment: boolean,
 *   isTest: boolean
 * }>} Immutable validated configuration object.
 */
export const validateEnv = (rawEnv = process.env) => {
  const errors = [];

  const nodeEnv = String(rawEnv.NODE_ENV || "development").trim().toLowerCase();
  if (!ALLOWED_NODE_ENVS.has(nodeEnv)) {
    errors.push(`Invalid NODE_ENV "${nodeEnv}": expected development, test, or production`);
  }

  const logLevel = String(rawEnv.LOG_LEVEL || "info").trim().toLowerCase();
  if (!ALLOWED_LOG_LEVELS.has(logLevel)) {
    errors.push(`Invalid LOG_LEVEL "${logLevel}": expected error, warn, info, or debug`);
  }

  let port = 5000;
  try {
    port = parsePort(rawEnv.PORT, 5000);
  } catch (error) {
    errors.push(error.message);
  }

  let mongoUri = "";
  try {
    mongoUri = validateMongoUri(rawEnv.MONGO_URI);
  } catch (error) {
    errors.push(error.message);
  }

  let corsCredentials = true;
  try {
    corsCredentials = parseBoolean(rawEnv.CORS_CREDENTIALS, true);
  } catch (error) {
    errors.push(error.message);
  }

  let corsOrigins = [];
  const rawCorsOrigin =
    rawEnv.CORS_ORIGIN !== undefined && String(rawEnv.CORS_ORIGIN).trim() !== ""
      ? rawEnv.CORS_ORIGIN
      : nodeEnv === "production"
        ? ""
        : DEFAULT_DEV_CORS_ORIGIN;

  if (!rawCorsOrigin) {
    errors.push("CORS_ORIGIN is required when NODE_ENV=production");
  } else {
    try {
      corsOrigins = parseOriginList(rawCorsOrigin, { allowWildcard: !corsCredentials });
      if (corsOrigins.length === 0) {
        errors.push("CORS_ORIGIN must contain at least one valid origin");
      }
    } catch (error) {
      errors.push(error.message);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n- ${errors.join("\n- ")}`);
  }

  return Object.freeze({
    nodeEnv,
    port,
    mongoUri,
    corsOrigins,
    corsCredentials,
    logLevel,
    isProduction: nodeEnv === "production",
    isDevelopment: nodeEnv === "development",
    isTest: nodeEnv === "test",
  });
};
