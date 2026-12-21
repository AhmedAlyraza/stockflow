import process from "node:process";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";


let mongoReplicaSet;

process.env.NODE_ENV = "test";
process.env.PORT = "5001";
process.env.CLIENT_URL = "http://localhost:5173";

// Pin MongoDB version for consistent test environments.
process.env.MONGOMS_VERSION = "8.3.18";

process.env.JWT_ACCESS_SECRET =
  "stockflow-vitest-access-secret-only-for-automated-tests-2026".padEnd(
    64,
    "a",
  );

process.env.JWT_REFRESH_SECRET =
  "stockflow-vitest-refresh-secret-only-for-automated-tests-2026".padEnd(
    64,
    "b",
  );

process.env.ACCESS_TOKEN_EXPIRES_IN = "15m";
process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS = "7";

beforeAll(async () => {
  mongoReplicaSet = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: "wiredTiger",
    },
  });

  await mongoose.connect(mongoReplicaSet.getUri(), {
    dbName: "stockflow_test",
  });
});

afterEach(async () => {
  const collections = mongoose.connection.collections;

  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  if (mongoReplicaSet) {
    await mongoReplicaSet.stop();
  }
});
