import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getDbReadyStateLabel } from "../src/config/db.js";
import { createCorsOptions, isOriginAllowed } from "../src/utils/cors.js";
import { parseBoolean, parseOriginList, parsePort, sanitizeLogValue } from "../src/utils/parse.js";

describe("parsePort", () => {
  it("returns fallback for empty input and parses valid integers", () => {
    assert.equal(parsePort(undefined, 5000), 5000);
    assert.equal(parsePort("", 3000), 3000);
    assert.equal(parsePort("8080", 5000), 8080);
    assert.equal(parsePort(65535, 5000), 65535);
  });

  it("rejects out-of-range or non-integer ports", () => {
    assert.throws(() => parsePort("0"), /between 1 and 65535/);
    assert.throws(() => parsePort("70000"), /between 1 and 65535/);
    assert.throws(() => parsePort("5000abc"), /must be an integer/);
    assert.throws(() => parsePort("-1"), /must be an integer/);
  });
});

describe("parseBoolean", () => {
  it("parses boolean primitives and valid strings", () => {
    assert.equal(parseBoolean(undefined, true), true);
    assert.equal(parseBoolean(true, false), true);
    assert.equal(parseBoolean("TRUE", false), true);
    assert.equal(parseBoolean("1", false), true);
    assert.equal(parseBoolean("false", true), false);
    assert.equal(parseBoolean("0", true), false);
  });

  it("throws on unrecognized values", () => {
    assert.throws(() => parseBoolean("yes"), /Invalid boolean value/);
  });
});

describe("parseOriginList", () => {
  it("deduplicates and normalizes valid origins", () => {
    assert.deepEqual(
      parseOriginList("http://localhost:5173/, http://localhost:5173, https://example.com"),
      ["http://localhost:5173", "https://example.com"]
    );
  });

  it("rejects URLs with paths, query strings, or non-http protocols", () => {
    assert.throws(() => parseOriginList("http://localhost:5173/app"), /must not include a path/);
    assert.throws(() => parseOriginList("ftp://example.com"), /unsupported protocol/);
    assert.throws(() => parseOriginList("not-a-url"), /must be a valid http/);
  });
});

describe("sanitizeLogValue", () => {
  it("removes CR, LF, and control characters", () => {
    assert.equal(sanitizeLogValue("ok\r\nforged-line\ttext"), "ok  forged-line text");
    assert.equal(sanitizeLogValue(null), "");
  });
});

describe("CORS helpers", () => {
  it("matches exact allowlisted origins and permits missing Origin header", () => {
    const allowed = ["http://localhost:5173"];
    assert.equal(isOriginAllowed(undefined, allowed), true);
    assert.equal(isOriginAllowed("http://localhost:5173", allowed), true);
    assert.equal(isOriginAllowed("http://localhost:5173.evil.com", allowed), false);
  });

  it("rejects disallowed origin via callback with 403 AppError", () => {
    const options = createCorsOptions({
      allowedOrigins: ["http://localhost:5173"],
      credentials: true,
    });

    options.origin("https://untrusted.example", (err, allowed) => {
      assert.ok(err);
      assert.equal(err.statusCode, 403);
      assert.equal(err.code, "CORS_ORIGIN_FORBIDDEN");
      assert.equal(allowed, undefined);
    });
  });
});

describe("getDbReadyStateLabel", () => {
  it("maps mongoose numeric states cleanly", () => {
    assert.equal(getDbReadyStateLabel(0), "disconnected");
    assert.equal(getDbReadyStateLabel(1), "connected");
    assert.equal(getDbReadyStateLabel(2), "connecting");
    assert.equal(getDbReadyStateLabel(3), "disconnecting");
    assert.equal(getDbReadyStateLabel(99), "unknown");
  });
});
