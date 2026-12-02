import reviewRoutes from "./routes/reviews";
import wishlistRoutes from "./routes/wishlist";
import searchRoutes from "./routes/search";
import categoryRoutes from "./routes/categories";
import orderRoutes from "./routes/orders";
import authRoutes from "./routes/auth";
import { authenticate } from "./middleware/authenticate";
import User from "./models/User";
import productRoutes from "./routes/products";

import express from "express";
import mongoose from "mongoose";
import { createClient } from "redis";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(helmet());
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());
app.use("/api/reviews", reviewRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);

app.get("/api/auth/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(res.locals.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt
    });
  } catch {
    res.status(500).json({
      message: "Unable to fetch profile"
    });
  }
});
app.use("/api/products", productRoutes);

const redis = createClient({
  url: `redis://${process.env.REDIS_HOST || "127.0.0.1"}:${process.env.REDIS_PORT || "6379"}`,
});

redis.on("error", (error) => {
  console.error("Redis error:", error);
});

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to AI-Powered E-Commerce API",
    version: "1.0.0",
  });
});

app.get("/health", (req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  const redisReady = redis.isReady;
  const healthy = mongoReady && redisReady;

  res.status(healthy ? 200 : 503).json({
    status: healthy ? "healthy" : "unhealthy",
    mongodb: mongoReady ? "connected" : "disconnected",
    redis: redisReady ? "connected" : "disconnected",
  });
});

async function startServer() {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI ||
        "mongodb://127.0.0.1:27017/ecommerce"
    );

    console.log("MongoDB connected successfully");

    await redis.connect();

    console.log("Redis connected successfully");

    app.listen(PORT, "127.0.0.1", () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    await Promise.allSettled([
      mongoose.disconnect(),
      redis.isOpen ? redis.quit() : Promise.resolve(),
    ]);
    process.exitCode = 1;
  }
}

startServer();
