import mongoose from "mongoose";
import config from "./index.js";

const connectDatabase = async () => {
  try {
    await mongoose.connect(config.database.uri, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    throw error;
  }
};

export default connectDatabase;
