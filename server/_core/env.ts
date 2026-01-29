// Environment configuration with production safety checks

function getRequiredEnv(key: string, defaultValue?: string): string {
  const value = process.env[key];

  if (!value && process.env.NODE_ENV === "production" && !defaultValue) {
    throw new Error(`Required environment variable ${key} is not set in production`);
  }

  return value ?? defaultValue ?? "";
}

function getSecretEnv(key: string): string {
  const value = process.env[key];

  if (!value && process.env.NODE_ENV === "production") {
    throw new Error(`Required secret ${key} is not set in production. This is a security risk.`);
  }

  if (!value) {
    console.warn(`[ENV] Warning: ${key} is not set. Using empty default for development.`);
  }

  return value ?? "";
}

export const ENV = {
  appId: getRequiredEnv("VITE_APP_ID"),
  cookieSecret: getSecretEnv("JWT_SECRET"),
  databaseUrl: getRequiredEnv("DATABASE_URL"),
  oAuthServerUrl: getRequiredEnv("OAUTH_SERVER_URL"),
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: getRequiredEnv("BUILT_IN_FORGE_API_URL"),
  forgeApiKey: getSecretEnv("BUILT_IN_FORGE_API_KEY"),
};

// Validate critical secrets on module load in production
if (ENV.isProduction) {
  if (!ENV.cookieSecret || ENV.cookieSecret.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
  }
  if (!ENV.forgeApiKey) {
    throw new Error("BUILT_IN_FORGE_API_KEY is required in production");
  }
}
