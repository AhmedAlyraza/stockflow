import mongoose from "mongoose";

import config from "./index.js";
import logger from "../utils/logger.js";

mongoose.connection.on("disconnected", () => {
  logger.warn("MongoDB connection disconnected");
});

mongoose.connection.on("error", (error) => {
  logger.error({ err: error }, "MongoDB connection error");
});

const connectDatabase = async () => {
  try {
    await mongoose.connect(config.database.uri, {
      serverSelectionTimeoutMS: 10000,
    });

    logger.info(
      {
        host: mongoose.connection.host,
        database: mongoose.connection.name,
      },
      "MongoDB connected successfully",
    );
  } catch (error) {
    logger.error(
      { err: error },
      "MongoDB connection failed",
    );

    throw error;
  }
};

export default connectDatabase;
