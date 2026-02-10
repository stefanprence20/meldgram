import { describe, it, expect, afterEach, vi } from "vitest";

describe("config", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it("should load config from environment variables", async () => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
    process.env.REDIS_URL = "redis://localhost:6379";
    process.env.S3_ENDPOINT = "http://localhost:9000";
    process.env.S3_BUCKET = "test-bucket";
    process.env.S3_ACCESS_KEY = "access";
    process.env.S3_SECRET_KEY = "secret";
    process.env.CDN_BASE_URL = "http://localhost:9000/test";

    const { config } = await import("@/shared/config");

    expect(config.database.url).toBe("postgresql://test:test@localhost:5432/test");
    expect(config.redis.url).toBe("redis://localhost:6379");
    expect(config.s3.bucket).toBe("test-bucket");
    expect(config.s3.region).toBe("us-east-1");
    expect(config.rateLimit.requestsPerMinute).toBe(100);
    expect(config.rateLimit.postsPerHour).toBe(50);
  });

  it("should throw when required env var is missing", async () => {
    process.env.DATABASE_URL = undefined;
    process.env.REDIS_URL = undefined;
    process.env.S3_ENDPOINT = undefined;
    process.env.S3_BUCKET = undefined;
    process.env.S3_ACCESS_KEY = undefined;
    process.env.S3_SECRET_KEY = undefined;
    process.env.CDN_BASE_URL = undefined;

    await expect(import("@/shared/config")).rejects.toThrow(
      "Missing required environment variable"
    );
  });

  it("should use fallback for optional env vars", async () => {
    process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test";
    process.env.REDIS_URL = "redis://localhost:6379";
    process.env.S3_ENDPOINT = "http://localhost:9000";
    process.env.S3_BUCKET = "test-bucket";
    process.env.S3_ACCESS_KEY = "access";
    process.env.S3_SECRET_KEY = "secret";
    process.env.CDN_BASE_URL = "http://localhost:9000/test";
    process.env.APP_URL = "";
    (process.env as Record<string, string | undefined>).NODE_ENV = "";

    const { config } = await import("@/shared/config");

    expect(config.app.url).toBe("http://localhost:3000");
    expect(config.app.nodeEnv).toBe("development");
  });
});
