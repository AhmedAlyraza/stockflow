import { randomUUID } from "node:crypto";
import pinoHttp from "pino-http";

import logger from "../utils/logger.js";

const requestLogger = pinoHttp({
  logger,

  genReqId: (req, res) => {
    const requestId = randomUUID();

    res.setHeader("X-Request-ID", requestId);

    return requestId;
  },

  customProps: (req) => ({
    requestId: req.id,
  }),

  customLogLevel: (req, res, err) => {
    if (err || res.statusCode >= 500) {
      return "error";
    }

    if (res.statusCode >= 400) {
      return "warn";
    }

    return "info";
  },

  customSuccessMessage: (req) => `${req.method} ${req.originalUrl} completed`,
  customErrorMessage: (req) => `${req.method} ${req.originalUrl} failed`,

  autoLogging: {
    ignore: (req) =>
      req.url === "/api/v1/health/live" || req.url === "/api/v1/health/ready",
  },
});

export default requestLogger;
