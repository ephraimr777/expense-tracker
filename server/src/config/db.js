import mongoose from "mongoose";

export async function connectDB(uri) {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not configured. Copy server/.env.example to server/.env and provide your MongoDB Atlas URI."
    );
  }
  mongoose.set("strictQuery", true);
  const conn = await mongoose.connect(uri, {
    autoIndex: true,
  });
  return conn;
}
