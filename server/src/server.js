import dotenv from "dotenv";

// Load environment variables before importing app
dotenv.config();

const { default: app } = await import("./app.js");

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`StockFlow API running on http://localhost:${PORT}`);
});

// Graceful shutdown
const shutdown = (signal) => {
  console.log(`${signal} received. Closing server...`);

  server.close(() => {
    console.log("HTTP server closed.");
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
