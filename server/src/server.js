import dotenv from "dotenv";

dotenv.config();

const { default: connectDatabase } = await import("./config/database.js");

const { default: app } = await import("./app.js");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB before accepting requests
    await connectDatabase();

    const server = app.listen(PORT, () => {
      console.log(`StockFlow API running on http://localhost:${PORT}`);
    });

    const shutdown = (signal) => {
      console.log(`${signal} received. Closing server...`);

      server.close(async () => {
        try {
          const mongoose = await import("mongoose");

          await mongoose.default.connection.close();

          console.log("MongoDB connection closed.");
          process.exit(0);
        } catch (error) {
          console.error("Shutdown error:", error.message);
          process.exit(1);
        }
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Unable to start StockFlow:", error.message);
    process.exit(1);
  }
};

startServer();
