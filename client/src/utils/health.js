/**
 * Format an uptime duration in seconds into a readable label.
 *
 * @param {unknown} seconds Raw uptime seconds.
 * @returns {string} Human-readable duration string.
 */
export const formatUptime = (seconds) => {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "0s";
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${remainingSeconds}s`;
};

/**
 * Normalize and validate an API /api/health payload.
 *
 * @param {unknown} payload Parsed JSON body from the health endpoint.
 * @returns {{
 *   status: string,
 *   service: string,
 *   environment: string,
 *   databaseStatus: string,
 *   uptimeLabel: string,
 *   timestamp: string
 * }} Safe normalized status summary.
 */
export const normalizeHealthResponse = (payload) => {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid health payload received from API");
  }

  const status = typeof payload.status === "string" ? payload.status : "unknown";
  const service = typeof payload.service === "string" ? payload.service : "boardlink-api";
  const environment = typeof payload.environment === "string" ? payload.environment : "unknown";
  const databaseStatus =
    payload.database && typeof payload.database.status === "string"
      ? payload.database.status
      : "unknown";
  const uptimeLabel = formatUptime(payload.uptimeSeconds);
  const timestamp = typeof payload.timestamp === "string" ? payload.timestamp : "";

  return {
    status,
    service,
    environment,
    databaseStatus,
    uptimeLabel,
    timestamp,
  };
};

/**
 * Fetch and normalize the backend /health status endpoint.
 *
 * @param {{
 *   apiBaseUrl: string,
 *   fetchImpl?: typeof fetch,
 *   signal?: AbortSignal
 * }} params Request dependencies.
 * @returns {Promise<ReturnType<typeof normalizeHealthResponse>>} Normalized API health status.
 */
export const fetchApiHealth = async ({ apiBaseUrl, fetchImpl = fetch, signal }) => {
  const endpoint = `${apiBaseUrl}/health`;
  const response = await fetchImpl(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    credentials: "include",
    signal,
  });

  if (!response.ok) {
    throw new Error(`Health check failed with HTTP ${response.status}`);
  }

  const data = await response.json();
  return normalizeHealthResponse(data);
};
