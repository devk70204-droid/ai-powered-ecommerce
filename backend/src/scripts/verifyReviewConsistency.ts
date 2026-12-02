import dotenv from "dotenv";
import mongoose from "mongoose";

import Product from "../models/Product";
import Review from "../models/Review";

import { getRatingSummary } from "../services/reviewRatings";

dotenv.config();

async function main() {
  const uri = process.env.MONGODB_URI || "";

  if (
    !uri.startsWith("mongodb://127.0.0.1:27017/ecommerce?") &&
    !uri.startsWith("mongodb://localhost:27017/ecommerce?")
  ) {
    throw new Error("Only local development database is allowed.");
  }

  await mongoose.connect(uri);

  try {
    const products = await Product.find().lean();

    let mismatches = 0;

    for (const product of products) {
      const summary = await getRatingSummary(
        product._id.toString()
      );

      if (
        product.rating !== summary.average ||
        product.reviewCount !== summary.total
      ) {
        mismatches++;

        console.error(`MISMATCH: ${product.name}`);
      }
    }

    const fixtureCount = await Product.countDocuments({
      category: "Development Fixtures"
    });

    const orphanReviews = await Review.aggregate([
      {
        $lookup: {
          from: Product.collection.name,
          localField: "product",
          foreignField: "_id",
          as: "linkedProduct"
        }
      },
      {
        $match: {
          linkedProduct: { $size: 0 }
        }
      },
      {
        $count: "total"
      }
    ]);

    const orphanCount = orphanReviews[0]?.total || 0;

    console.log(`Products checked: ${products.length}`);
    console.log(`Rating mismatches: ${mismatches}`);
    console.log(`Temporary fixture products: ${fixtureCount}`);
    console.log(`Orphan reviews: ${orphanCount}`);

    if (mismatches || fixtureCount || orphanCount) {
      throw new Error("Catalogue consistency check failed.");
    }

    console.log("PASS: Catalogue and review data are consistent.");

  } finally {
    await mongoose.disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
