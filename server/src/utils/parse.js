/**
 * Parse and validate a TCP port value.
 *
 * @param {string | number | undefined} value Raw port value.
 * @param {number} [fallback=5000] Default port when value is undefined or blank.
 * @returns {number} Valid port number between 1 and 65535.
 */
export const parsePort = (value, fallback = 5000) => {
  if (value === undefined || value === null || String(value).trim() === "") {
    return fallback;
  }

  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) {
    throw new Error(`Invalid PORT "${raw}": must be an integer between 1 and 65535`);
  }

  const parsed = Number.parseInt(raw, 10);
  if (parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT "${raw}": must be between 1 and 65535`);
  }

  return parsed;
};

/**
 * Parse a boolean environment flag.
 *
 * @param {string | boolean | undefined} value Raw boolean input.
 * @param {boolean} [fallback=false] Default value when input is undefined or blank.
 * @returns {boolean} Parsed boolean value.
 */
export const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || String(value).trim() === "") {
    return fallback;
  }

  if (typeof value === "boolean") {
    return value;
  }

  const normalized = String(value).trim().toLowerCase();
  if (normalized === "true" || normalized === "1") {
    return true;
  }
  if (normalized === "false" || normalized === "0") {
    return false;
  }

  throw new Error(`Invalid boolean value "${value}": expected true, false, 1, or 0`);
};

/**
 * Parse and validate a comma-separated list of HTTP(S) CORS origins.
 *
 * @param {string | undefined} rawOrigins Comma-separated origin strings.
 * @param {{ allowWildcard?: boolean }} [options] Validation options.
 * @returns {string[]} Deduplicated normalized origin URLs.
 */
export const parseOriginList = (rawOrigins, { allowWildcard = false } = {}) => {
  if (rawOrigins === undefined || rawOrigins === null || String(rawOrigins).trim() === "") {
    return [];
  }

  const origins = new Set();
  const entries = String(rawOrigins)
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const entry of entries) {
    if (entry === "*") {
      if (!allowWildcard) {
        throw new Error('Wildcard CORS origin "*" is not permitted when credentials are enabled');
      }
      origins.add("*");
      continue;
    }

    let parsed;
    try {
      parsed = new URL(entry);
    } catch {
      throw new Error(`Invalid CORS origin "${entry}": must be a valid http:// or https:// URL`);
    }

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error(`Invalid CORS origin "${entry}": unsupported protocol "${parsed.protocol}"`);
    }

    if (parsed.pathname !== "/" || parsed.search || parsed.hash) {
      throw new Error(`Invalid CORS origin "${entry}": must not include a path, query string, or hash`);
    }

    origins.add(parsed.origin);
  }

  return [...origins];
};

/**
 * Strip ASCII control characters (including CR/LF) from untrusted log values.
 *
 * @param {unknown} value Raw value to sanitize before logging.
 * @returns {string} Single-line safe string.
 */
export const sanitizeLogValue = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return Array.from(String(value))
    .map((char) => {
      const code = char.charCodeAt(0);
      return code < 32 || code === 127 ? " " : char;
    })
    .join("")
    .trim();
};
