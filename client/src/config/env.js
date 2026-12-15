const DEFAULT_API_BASE_URL = "http://localhost:5000/api";
const DEFAULT_APP_NAME = "BoardLink";

/**
 * Validate and normalize client API base URL (absolute HTTP(S) URL or relative path).
 *
 * @param {string | undefined} rawUrl Raw VITE_API_BASE_URL value.
 * @returns {string} Normalized base URL without trailing slash.
 */
export const validateApiBaseUrl = (rawUrl) => {
  if (rawUrl === undefined || rawUrl === null || String(rawUrl).trim() === "") {
    return DEFAULT_API_BASE_URL;
  }

  const trimmed = String(rawUrl).trim();
  if (trimmed.startsWith("/")) {
    return trimmed.length > 1 ? trimmed.replace(/\/+$/, "") : trimmed;
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid VITE_API_BASE_URL "${trimmed}": expected http(s) URL or relative path`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Invalid VITE_API_BASE_URL "${trimmed}": unsupported protocol "${parsed.protocol}"`);
  }

  return parsed.toString().replace(/\/+$/, "");
};

/**
 * Parse and validate frontend environment configuration.
 *
 * @param {Record<string, string | undefined>} [rawEnv] Vite environment object.
 * @returns {Readonly<{ apiBaseUrl: string, appName: string }>} Validated client config.
 */
export const parseClientEnv = (rawEnv = import.meta.env ?? {}) => {
  const apiBaseUrl = validateApiBaseUrl(rawEnv.VITE_API_BASE_URL);
  const rawName = rawEnv.VITE_APP_NAME;
  const appName = rawName && String(rawName).trim() ? String(rawName).trim() : DEFAULT_APP_NAME;

  return Object.freeze({
    apiBaseUrl,
    appName,
  });
};
