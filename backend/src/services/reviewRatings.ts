import mongoose from "mongoose";
import type { ClientSession } from "mongoose";

import Review from "../models/Review";
import Product from "../models/Product";

export async function getRatingSummary(
  productId: string,
  session?: ClientSession
) {
  const aggregation = Review.aggregate<{
    _id: number;
    count: number;
  }>([
    {
      $match: {
        product: new mongoose.Types.ObjectId(productId)
      }
    },
    {
      $group: {
        _id: "$rating",
        count: { $sum: 1 }
      }
    }
  ]);

  if (session) {
    aggregation.session(session);
  }

  const groups = await aggregation;

  const distribution: Record<number, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0
  };

  let total = 0;
  let weightedSum = 0;

  for (const group of groups) {
    distribution[group._id] = group.count;

    total += group.count;
    weightedSum += group._id * group.count;
  }

  const average = total > 0
    ? Math.round((weightedSum / total) * 10) / 10
    : 0;

  return {
    average,
    total,
    distribution
  };
}

export async function refreshProductRating(
  productId: string,
  session: ClientSession
) {
  const summary = await getRatingSummary(
    productId,
    session
  );

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        rating: summary.average,
        reviewCount: summary.total
      }
    },
    { session }
  );

  return summary;
}
