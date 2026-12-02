import mongoose from "mongoose";
import dotenv from "dotenv";
import { z } from "zod";
import path from "node:path";
import {
  readFileSync,
  existsSync
} from "node:fs";
import Product from "./models/Product";

dotenv.config();

const schema = z.object({
  name: z.string().trim().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  originalPrice: z.number().nonnegative().optional(),
  image: z.string().startsWith("/products/"),
  emoji: z.string().default("📦"),
  rating: z.number().min(0).max(5),
  stock: z.number().int().nonnegative()
});

async function main() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI missing");
  }

  const raw = JSON.parse(
    readFileSync(
      "src/data/products.json",
      "utf8"
    ).replace(/^\uFEFF/, "")
  );

  const products = z.array(schema).min(1).parse(raw);

  const names = new Set<string>();
  const publicDir = path.resolve("../frontend/public");

  for (const product of products) {
    const key = product.name.toLowerCase();

    if (names.has(key)) {
      throw new Error(`Duplicate name: ${product.name}`);
    }

    names.add(key);

    const file = path.resolve(
      publicDir,
      product.image.slice(1)
    );

    if (
      !file.startsWith(publicDir + path.sep) ||
      !existsSync(file)
    ) {
      throw new Error(
        `Image missing: ${product.name}`
      );
    }
  }

  await mongoose.connect(uri);

  const before = await Product.countDocuments();
  const now = new Date();

  const result = await Product.bulkWrite(
    products.map(product => ({
      updateOne: {
        filter: { name: product.name },
        update: {
          $setOnInsert: {
            ...product,
            rating: 0,
            reviewCount: 0,
            createdAt: now,
            updatedAt: now
          }
        },
        upsert: true,
        timestamps: false
      }
    })),
    { ordered: true }
  );

  const after = await Product.countDocuments();

  console.log("------------------------------");
  console.log("Catalogue seed completed");
  console.log(`Dataset products: ${products.length}`);
  console.log(`Products before: ${before}`);
  console.log(`New products inserted: ${result.upsertedCount}`);
  console.log(`Existing products modified: ${result.modifiedCount}`);
  console.log(`Products after: ${after}`);
  console.log("------------------------------");
}

main()
  .catch(error => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
