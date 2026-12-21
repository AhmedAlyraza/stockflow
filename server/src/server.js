import dotenv from "dotenv";

dotenv.config();

const { default: config } = await import("./config/index.js");
const { default: connectDatabase } = await import("./config/database.js");
const { default: app } = await import("./app.js");
const { default: logger } = await import("./utils/logger.js");

const startServer = async () => {
  try {
    await connectDatabase();

    const server = app.listen(config.app.port, () => {
      logger.info(
        {
          port: config.app.port,
          environment: process.env.NODE_ENV || "development",
        },
        `${config.app.name} API started successfully`,
      );
    });

    server.on("error", (error) => {
      logger.fatal({ err: error }, "HTTP server error");
      process.exit(1);
    });

    let isShuttingDown = false;

    const shutdown = (signal) => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      logger.info({ signal }, "Shutdown signal received");

      server.close(async (error) => {
        try {
          if (error) {
            throw error;
          }

          const mongoose = await import("mongoose");

          await mongoose.default.connection.close();

          logger.info("Database connection closed");

          process.exit(0);
        } catch (shutdownError) {
          logger.fatal(
            { err: shutdownError },
            "Graceful shutdown failed",
          );

          process.exit(1);
        }
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.fatal(
      { err: error },
      "Application startup failed",
    );

    process.exit(1);
  }
};

startServer();
