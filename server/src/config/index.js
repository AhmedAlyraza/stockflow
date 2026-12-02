import env from "./env.js";

const config = Object.freeze({
  app: {
    name: "StockFlow",
    environment: env.NODE_ENV,
    port: env.PORT,
    clientUrl: env.CLIENT_URL,
    isProduction: env.NODE_ENV === "production",
    isDevelopment: env.NODE_ENV === "development",
  },

  database: {
    uri: env.MONGODB_URI,
  },
});

export default config;
