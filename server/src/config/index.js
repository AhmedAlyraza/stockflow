import env from "./env.js";

const config = Object.freeze({
  app: {
    name: "StockFlow",
    environment: env.NODE_ENV,
    port: env.PORT,
    clientUrl: env.CLIENT_URL,
    isProduction: env.NODE_ENV === "production",
    isDevelopment: env.NODE_ENV === "development",
    isTest: env.NODE_ENV === "test",
    trustProxy: env.TRUST_PROXY === "true",
  },

  database: {
    uri: env.MONGODB_URI,
  },

  auth: {
    accessTokenSecret: env.JWT_ACCESS_SECRET,
    refreshTokenSecret: env.JWT_REFRESH_SECRET,
    accessTokenExpiresIn: env.ACCESS_TOKEN_EXPIRES_IN,
    refreshTokenExpiresInDays: env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
  },

  security: {
    apiRateLimitWindowMs: env.API_RATE_LIMIT_WINDOW_MS,
    apiRateLimitMax: env.API_RATE_LIMIT_MAX,
  },
});

export default config;
