import { AppError } from "../middleware/error.middleware.js";

/**
 * Determine whether a request Origin header is permitted by the allowlist.
 * Requests without an Origin header (e.g., same-origin tools, health checks) are allowed.
 *
 * @param {string | undefined} origin Incoming Origin header.
 * @param {string[]} allowedOrigins Configured origin allowlist.
 * @returns {boolean} True when the origin is permitted.
 */
export const isOriginAllowed = (origin, allowedOrigins) => {
  if (!origin) {
    return true;
  }

  if (allowedOrigins.includes("*")) {
    return true;
  }

  return allowedOrigins.includes(origin);
};

/**
 * Build hardened CORS middleware configuration for Express.
 *
 * @param {{ allowedOrigins: string[], credentials?: boolean }} config CORS configuration.
 * @returns {import("cors").CorsOptions} Configured cors options object.
 */
export const createCorsOptions = ({ allowedOrigins, credentials = true }) => ({
  origin(requestOrigin, callback) {
    if (isOriginAllowed(requestOrigin, allowedOrigins)) {
      return callback(null, true);
    }

    return callback(
      new AppError(403, "CORS_ORIGIN_FORBIDDEN", "Origin is not allowed by CORS policy")
    );
  },
  credentials,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  exposedHeaders: ["X-Request-Id"],
  maxAge: 600,
  optionsSuccessStatus: 204,
});
