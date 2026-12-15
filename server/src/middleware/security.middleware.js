import helmet from "helmet";

/**
 * Build base security header middleware stack for the Express API.
 *
 * @param {{ isProduction?: boolean }} [options] Runtime flags.
 * @returns {import("express").RequestHandler[]} Security middleware handlers.
 */
export const createSecurityMiddleware = ({ isProduction = false } = {}) => {
  const helmetMiddleware = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
      },
    },
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    crossOriginResourcePolicy: { policy: "same-site" },
    hsts: isProduction
      ? { maxAge: 31536000, includeSubDomains: true }
      : false,
  });

  const extraHeadersMiddleware = (_req, res, next) => {
    res.setHeader("Permissions-Policy", "camera=(), geolocation=(), microphone=()");
    res.vary("Origin");
    next();
  };

  return [helmetMiddleware, extraHeadersMiddleware];
};
