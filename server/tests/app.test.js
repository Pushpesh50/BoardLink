import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { createApp } from "../src/app.js";
import { validateEnv } from "../src/config/env.js";

describe("Express app security headers, CORS, and health route", () => {
  let server;
  let baseUrl;

  before(async () => {
    const config = validateEnv({
      NODE_ENV: "test",
      MONGO_URI: "mongodb://127.0.0.1:27017/boardlink_test",
      CORS_ORIGIN: "http://localhost:5173",
      CORS_CREDENTIALS: "true",
    });

    const app = createApp(config, { getDbState: () => 1 });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("serves /api/health with security headers and hides x-powered-by", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.status, "ok");
    assert.equal(body.database.status, "connected");
    assert.equal(response.headers.get("x-powered-by"), null);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    assert.match(response.headers.get("permissions-policy") || "", /camera=\(\)/);
  });

  it("grants CORS headers for allowlisted origins and handles preflight OPTIONS", async () => {
    const response = await fetch(`${baseUrl}/api/health`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:5173",
        "Access-Control-Request-Method": "GET",
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "http://localhost:5173");
    assert.equal(response.headers.get("access-control-allow-credentials"), "true");
  });

  it("rejects non-allowlisted origins with HTTP 403", async () => {
    const response = await fetch(`${baseUrl}/api/health`, {
      headers: {
        Origin: "https://malicious.example",
      },
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(body.success, false);
    assert.equal(body.error.code, "CORS_ORIGIN_FORBIDDEN");
  });

  it("returns structured 404 for unknown routes", async () => {
    const response = await fetch(`${baseUrl}/api/non-existent`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.error.code, "NOT_FOUND");
  });
});
