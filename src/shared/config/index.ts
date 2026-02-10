function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  database: {
    url: requireEnv("DATABASE_URL"),
  },
  redis: {
    url: requireEnv("REDIS_URL"),
  },
  s3: {
    endpoint: requireEnv("S3_ENDPOINT"),
    bucket: requireEnv("S3_BUCKET"),
    accessKey: requireEnv("S3_ACCESS_KEY"),
    secretKey: requireEnv("S3_SECRET_KEY"),
    region: optionalEnv("S3_REGION", "us-east-1"),
  },
  cdn: {
    baseUrl: requireEnv("CDN_BASE_URL"),
  },
  app: {
    url: optionalEnv("APP_URL", "http://localhost:3000"),
    nodeEnv: optionalEnv("NODE_ENV", "development"),
  },
  rateLimit: {
    requestsPerMinute: parseInt(optionalEnv("RATE_LIMIT_REQUESTS_PER_MINUTE", "100"), 10),
    postsPerHour: parseInt(optionalEnv("RATE_LIMIT_POSTS_PER_HOUR", "50"), 10),
  },
} as const;
