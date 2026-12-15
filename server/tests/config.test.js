import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateEnv, validateMongoUri } from "../src/config/env.js";

describe("validateMongoUri", () => {
  it("accepts standard mongodb:// and mongodb+srv:// URIs", () => {
    assert.equal(
      validateMongoUri("  mongodb://127.0.0.1:27017/boardlink  "),
      "mongodb://127.0.0.1:27017/boardlink"
    );
    assert.equal(
      validateMongoUri("mongodb+srv://cluster0.example.net/boardlink"),
      "mongodb+srv://cluster0.example.net/boardlink"
    );
  });

  it("rejects missing or non-mongo URIs", () => {
    assert.throws(() => validateMongoUri(""), /MONGO_URI is required/);
    assert.throws(() => validateMongoUri("http://localhost:27017/db"), /unsupported protocol/);
    assert.throws(() => validateMongoUri("not-a-uri"), /must be a valid mongodb/);
  });
});

describe("validateEnv", () => {
  it("builds frozen config with development defaults when MONGO_URI is provided", () => {
    const config = validateEnv({
      MONGO_URI: "mongodb://127.0.0.1:27017/boardlink",
    });

    assert.equal(Object.isFrozen(config), true);
    assert.equal(config.nodeEnv, "development");
    assert.equal(config.port, 5000);
    assert.equal(config.mongoUri, "mongodb://127.0.0.1:27017/boardlink");
    assert.deepEqual(config.corsOrigins, ["http://localhost:5173"]);
    assert.equal(config.corsCredentials, true);
    assert.equal(config.logLevel, "info");
    assert.equal(config.isDevelopment, true);
    assert.equal(config.isProduction, false);
  });

  it("normalizes comma-separated origins and numeric port", () => {
    const config = validateEnv({
      NODE_ENV: "production",
      PORT: "8080",
      MONGO_URI: "mongodb://mongo:27017/boardlink",
      CORS_ORIGIN: "https://app.boardlink.dev/, https://admin.boardlink.dev",
      CORS_CREDENTIALS: "false",
      LOG_LEVEL: "warn",
    });

    assert.equal(config.port, 8080);
    assert.equal(config.isProduction, true);
    assert.equal(config.corsCredentials, false);
    assert.equal(config.logLevel, "warn");
    assert.deepEqual(config.corsOrigins, [
      "https://app.boardlink.dev",
      "https://admin.boardlink.dev",
    ]);
  });

  it("rejects wildcard CORS_ORIGIN when CORS_CREDENTIALS is true", () => {
    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "development",
          MONGO_URI: "mongodb://127.0.0.1:27017/boardlink",
          CORS_ORIGIN: "*",
          CORS_CREDENTIALS: "true",
        }),
      /Wildcard CORS origin "\*" is not permitted/
    );
  });

  it("requires explicit CORS_ORIGIN in production", () => {
    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "production",
          MONGO_URI: "mongodb://127.0.0.1:27017/boardlink",
        }),
      /CORS_ORIGIN is required when NODE_ENV=production/
    );
  });

  it("aggregates multiple validation failures", () => {
    assert.throws(
      () =>
        validateEnv({
          NODE_ENV: "staging",
          PORT: "99999",
          MONGO_URI: "",
          LOG_LEVEL: "verbose",
        }),
      (error) => {
        assert.match(error.message, /Invalid NODE_ENV/);
        assert.match(error.message, /Invalid PORT/);
        assert.match(error.message, /MONGO_URI is required/);
        assert.match(error.message, /Invalid LOG_LEVEL/);
        return true;
      }
    );
  });
});
