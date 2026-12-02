import dotenv from "dotenv";

dotenv.config();

const { default: config } = await import("./config/index.js");
const { default: connectDatabase } = await import("./config/database.js");
const { default: app } = await import("./app.js");

const startServer = async () => {
  try {
    await connectDatabase();

    const server = app.listen(config.app.port, () => {
      console.log(`${config.app.name} API running on port ${config.app.port}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing server...`);

      server.close(async () => {
        try {
          const mongoose = await import("mongoose");

          await mongoose.default.connection.close();

          console.log("Database connection closed.");
          process.exit(0);
        } catch (error) {
          console.error("Shutdown failed:", error.message);
          process.exit(1);
        }
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Application startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
