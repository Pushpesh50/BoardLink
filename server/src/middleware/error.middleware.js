import { sanitizeLogValue } from "../utils/parse.js";

/**
 * Operational application error with HTTP status code and machine-readable code.
 */
export class AppError extends Error {
  /**
   * @param {number} statusCode HTTP status code.
   * @param {string} code Stable machine-readable error identifier.
   * @param {string} message Human-readable error message.
   */
  constructor(statusCode, code, message) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
  }
}

/**
 * Forward unmatched routes to the centralized error handler.
 */
export const notFoundHandler = (req, _res, next) => {
  next(
    new AppError(
      404,
      "NOT_FOUND",
      `Route not found: ${sanitizeLogValue(req.method)} ${sanitizeLogValue(req.originalUrl)}`
    )
  );
};

/**
 * Create the Express error-handling middleware configured for the runtime environment.
 *
 * @param {{ isProduction?: boolean }} [options] Middleware options.
 * @returns {import("express").ErrorRequestHandler} Express error middleware.
 */
export const createErrorHandler = ({ isProduction = false } = {}) => {
  return (err, _req, res, _next) => {
    const isJsonSyntaxError = err instanceof SyntaxError && err.type === "entity.parse.failed";
    const statusCode = isJsonSyntaxError ? 400 : err.statusCode || 500;
    const code = isJsonSyntaxError ? "INVALID_JSON" : err.code || "INTERNAL_SERVER_ERROR";

    const message =
      statusCode >= 500 && isProduction
        ? "An unexpected internal server error occurred"
        : err.message || "Internal server error";

    if (statusCode >= 500) {
      console.error(`[${code}] ${sanitizeLogValue(err.message)}`);
    }

    res.status(statusCode).json({
      success: false,
      error: {
        code,
        message,
      },
    });
  };
};
