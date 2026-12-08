
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";

let mongoReplicaSet;

process.env.NODE_ENV = "test";
process.env.PORT = "5001";
process.env.CLIENT_URL = "http://localhost:5173";

process.env.JWT_ACCESS_SECRET =
  "test-access-secret-which-is-long-enough-for-testing-123456";

process.env.JWT_REFRESH_SECRET =
  "test-refresh-secret-which-is-different-and-long-enough-123456";

process.env.ACCESS_TOKEN_EXPIRES_IN = "15m";
process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS = "7";

// If your Zod environment schema requires additional variables,
// define their safe test values here before importing the app.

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
  await mongoose.disconnect();

  if (mongoReplicaSet) {
    await mongoReplicaSet.stop();
  }
});
