import dotenv from "dotenv";
import mongoose from "mongoose";

import { mkdirSync, writeFileSync } from "node:fs";

import Product from "../models/Product";
import Review from "../models/Review";

import { refreshProductRating } from "../services/reviewRatings";

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI || "";

  if (
    !uri.startsWith("mongodb://127.0.0.1:27017/ecommerce?") &&
    !uri.startsWith("mongodb://localhost:27017/ecommerce?")
  ) {
    throw new Error("Migration restricted to local development database.");
  }

  await mongoose.connect(uri);

  try {
    await Review.init();

    const products = await Product.find()
      .select("_id name rating reviewCount")
      .lean();

    mkdirSync("backups", { recursive: true });

    const filename =
      `backups/rating-migration-${Date.now()}.json`;

    writeFileSync(
      filename,
      JSON.stringify(products, null, 2)
    );

    console.log(`Backup created: ${filename}`);

    let reviewed = 0;
    let unrated = 0;

    for (const product of products) {
      const summary = await mongoose.connection.transaction(
        session => refreshProductRating(
          product._id.toString(),
          session
        )
      );

      if (summary.total > 0) {
        reviewed++;
      } else {
        unrated++;
      }
    }

    console.log(`Total products: ${products.length}`);
    console.log(`Products with reviews: ${reviewed}`);
    console.log(`Products without reviews: ${unrated}`);

    console.log("PASS: Genuine rating migration completed.");

  } finally {
    await mongoose.disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
