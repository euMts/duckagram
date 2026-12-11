import "server-only";
import mongoose from "mongoose";

const globalMongo = globalThis as typeof globalThis & { duckagramMongo?: Promise<typeof mongoose> };

export function connectMongo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required.");
  globalMongo.duckagramMongo ??= mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }).catch((error) => {
    delete globalMongo.duckagramMongo;
    throw error;
  });
  return globalMongo.duckagramMongo;
}
