import { describe, expect, it } from "vitest";
import { parseClientEnv, validateApiBaseUrl } from "../config/env.js";
import { fetchApiHealth, formatUptime, normalizeHealthResponse } from "../utils/health.js";

describe("client config validation", () => {
  it("returns default config when environment variables are omitted", () => {
    const config = parseClientEnv({});
    expect(Object.isFrozen(config)).toBe(true);
    expect(config.apiBaseUrl).toBe("http://localhost:5000/api");
    expect(config.appName).toBe("BoardLink");
  });

  it("normalizes trailing slashes and supports relative API paths", () => {
    expect(validateApiBaseUrl("https://api.boardlink.dev/api/")).toBe(
      "https://api.boardlink.dev/api"
    );
    expect(validateApiBaseUrl("/api/")).toBe("/api");
  });

  it("rejects invalid or non-HTTP(S) API URLs", () => {
    expect(() => validateApiBaseUrl("javascript:alert(1)")).toThrow(/unsupported protocol/);
    expect(() => validateApiBaseUrl("not-a-valid-url")).toThrow(/Invalid VITE_API_BASE_URL/);
  });
});

describe("client health utilities", () => {
  it("formats uptime seconds across ranges", () => {
    expect(formatUptime(-1)).toBe("0s");
    expect(formatUptime(42)).toBe("42s");
    expect(formatUptime(125)).toBe("2m 5s");
    expect(formatUptime(7320)).toBe("2h 2m");
  });

  it("normalizes valid health payloads and rejects invalid payloads", () => {
    const normalized = normalizeHealthResponse({
      status: "ok",
      service: "boardlink-api",
      environment: "development",
      database: { status: "connected" },
      uptimeSeconds: 95,
      timestamp: "2026-12-15T00:00:00.000Z",
    });

    expect(normalized).toEqual({
      status: "ok",
      service: "boardlink-api",
      environment: "development",
      databaseStatus: "connected",
      uptimeLabel: "1m 35s",
      timestamp: "2026-12-15T00:00:00.000Z",
    });

    expect(() => normalizeHealthResponse(null)).toThrow(/Invalid health payload/);
  });

  it("fetches API health and throws on HTTP failures", async () => {
    const okFetch = async () => ({
      ok: true,
      json: async () => ({
        status: "ok",
        service: "boardlink-api",
        environment: "test",
        database: { status: "connected" },
        uptimeSeconds: 12,
        timestamp: "2026-12-15T00:00:00.000Z",
      }),
    });

    const health = await fetchApiHealth({
      apiBaseUrl: "http://localhost:5000/api",
      fetchImpl: okFetch,
    });
    expect(health.status).toBe("ok");
    expect(health.databaseStatus).toBe("connected");

    const errorFetch = async () => ({ ok: false, status: 503 });
    await expect(
      fetchApiHealth({
        apiBaseUrl: "http://localhost:5000/api",
        fetchImpl: errorFetch,
      })
    ).rejects.toThrow(/HTTP 503/);
  });
});
