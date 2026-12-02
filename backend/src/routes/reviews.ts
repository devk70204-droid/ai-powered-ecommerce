import { Router } from "express";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import Review from "../models/Review";
import Product from "../models/Product";
import Order from "../models/Order";

import { authenticate } from "../middleware/authenticate";

import {
  getRatingSummary,
  refreshProductRating
} from "../services/reviewRatings";

const router = Router();

function publicReviewerName(name?: string) {
  const parts = (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) {
    return "Customer";
  }

  return [
    parts[0],
    ...parts.slice(1).map(part => `${part.charAt(0)}.`)
  ].join(" ");
}


const idSchema = z.string().regex(
  /^[a-fA-F0-9]{24}$/
);

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),

  title: z.string()
    .trim()
    .min(3)
    .max(100),

  comment: z.string()
    .trim()
    .min(10)
    .max(2000)
}).strict();

const querySchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .max(10000)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(50)
    .default(10),

  rating: z.coerce.number()
    .int()
    .min(1)
    .max(5)
    .optional(),

  sort: z.enum([
    "newest",
    "oldest",
    "highest",
    "lowest"
  ]).default("newest")
});

const readLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
});

class ReviewError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

function handleError(
  error: unknown
): { status: number; message: string } {
  if (error instanceof ReviewError) {
    return {
      status: error.status,
      message: error.message
    };
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  ) {
    return {
      status: 409,
      message: "You have already reviewed this product."
    };
  }

  console.error("Review operation failed:", error);

  return {
    status: 500,
    message: "Unable to complete review operation."
  };
}

// Public product reviews and rating summary.

router.get("/:productId", readLimiter, async (req, res) => {
  try {
    const productId = idSchema.parse(req.params.productId);
    const query = querySchema.parse(req.query);

    if (!await Product.exists({ _id: productId })) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    const filter: {
      product: string;
      rating?: number;
    } = {
      product: productId
    };

    if (query.rating !== undefined) {
      filter.rating = query.rating;
    }

    const sorts: Record<
      string,
      Record<string, 1 | -1>
    > = {
      newest: { createdAt: -1, _id: -1 },
      oldest: { createdAt: 1, _id: 1 },
      highest: { rating: -1, createdAt: -1, _id: -1 },
      lowest: { rating: 1, createdAt: -1, _id: -1 }
    };

    const [records, total, summary] = await Promise.all([
      Review.find(filter)
        .select(
          "rating title comment verifiedPurchase createdAt updatedAt user"
        )
        .populate("user", "name")
        .sort(sorts[query.sort])
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),

      Review.countDocuments(filter),

      getRatingSummary(productId)
    ]);

    const reviews = records.map(record => {
      const author = record.user as unknown as {
        name?: string;
      } | null;

      return {
        _id: record._id,
        rating: record.rating,
        title: record.title,
        comment: record.comment,
        verifiedPurchase: record.verifiedPurchase,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        author: publicReviewerName(author?.name)
      };
    });

    return res.json({
      reviews,
      summary,
      pagination: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
        hasNextPage: query.page * query.limit < total
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: "Invalid review query"
      });
    }

    const result = handleError(error);

    return res.status(result.status).json({
      message: result.message
    });
  }
});

// Check whether a customer can review a product.

router.get(
  "/:productId/eligibility",
  readLimiter,
  authenticate,
  async (req, res) => {
    try {
      const productId = idSchema.parse(
        req.params.productId
      );

      const userId = res.locals.userId;

      if (!await Product.exists({ _id: productId })) {
        return res.status(404).json({
          message: "Product not found"
        });
      }

      const [order, existingReview] = await Promise.all([
        Order.exists({
          user: userId,
          status: "delivered",
          "items.product": productId
        }),

        Review.findOne({
          user: userId,
          product: productId
        })
        .select("rating title comment createdAt updatedAt")
        .lean()
      ]);

      return res.json({
        verifiedPurchase: Boolean(order),

        canReview:
          Boolean(order) && !existingReview,

        existingReview: existingReview || null,

        reason: existingReview
          ? "You have already reviewed this product."
          : order
            ? "You can review this product."
            : "A delivered order is required to review this product."
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid product ID"
        });
      }

      const result = handleError(error);

      return res.status(result.status).json({
        message: result.message
      });
    }
  }
);

// Create verified purchase review.

router.post(
  "/:productId",
  writeLimiter,
  authenticate,
  async (req, res) => {
    try {
      const productId = idSchema.parse(
        req.params.productId
      );

      const input = reviewSchema.parse(req.body);

      const userId = res.locals.userId;

      await Review.init();

      const result = await mongoose.connection.transaction(
        async session => {
          const product = await Product.exists({
            _id: productId
          }).session(session);

          if (!product) {
            throw new ReviewError(
              404,
              "Product not found"
            );
          }

          const order = await Order.findOne({
            user: userId,
            status: "delivered",
            "items.product": productId
          })
          .select("_id")
          .session(session);

          if (!order) {
            throw new ReviewError(
              403,
              "A delivered order is required."
            );
          }

          const existing = await Review.exists({
            user: userId,
            product: productId
          }).session(session);

          if (existing) {
            throw new ReviewError(
              409,
              "You have already reviewed this product."
            );
          }

          const [review] = await Review.create(
            [{
              user: userId,
              product: productId,
              order: order._id,
              rating: input.rating,
              title: input.title,
              comment: input.comment,
              verifiedPurchase: true
            }],
            { session }
          );

          const summary = await refreshProductRating(
            productId,
            session
          );

          return {
            reviewId: review._id,
            summary
          };
        }
      );

      return res.status(201).json({
        message: "Review submitted successfully",
        ...result
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid review data"
        });
      }

      const result = handleError(error);

      return res.status(result.status).json({
        message: result.message
      });
    }
  }
);

// Edit an existing review.

router.patch(
  "/:productId/:reviewId",
  writeLimiter,
  authenticate,
  async (req, res) => {
    try {
      const productId = idSchema.parse(
        req.params.productId
      );

      const reviewId = idSchema.parse(
        req.params.reviewId
      );

      const input = reviewSchema.parse(req.body);

      const userId = res.locals.userId;

      const result = await mongoose.connection.transaction(
        async session => {
          const review = await Review.findOneAndUpdate(
            {
              _id: reviewId,
              product: productId,
              user: userId
            },
            {
              $set: input
            },
            {
              new: true,
              runValidators: true,
              session
            }
          );

          if (!review) {
            throw new ReviewError(
              404,
              "Review not found"
            );
          }

          const summary = await refreshProductRating(
            productId,
            session
          );

          return {
            reviewId: review._id,
            summary
          };
        }
      );

      return res.json({
        message: "Review updated successfully",
        ...result
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid review data"
        });
      }

      const result = handleError(error);

      return res.status(result.status).json({
        message: result.message
      });
    }
  }
);

// Delete a customer-owned review.

router.delete(
  "/:productId/:reviewId",
  writeLimiter,
  authenticate,
  async (req, res) => {
    try {
      const productId = idSchema.parse(
        req.params.productId
      );

      const reviewId = idSchema.parse(
        req.params.reviewId
      );

      const userId = res.locals.userId;

      const summary = await mongoose.connection.transaction(
        async session => {
          const review = await Review.findOneAndDelete(
            {
              _id: reviewId,
              product: productId,
              user: userId
            },
            { session }
          );

          if (!review) {
            throw new ReviewError(
              404,
              "Review not found"
            );
          }

          return refreshProductRating(
            productId,
            session
          );
        }
      );

      return res.json({
        message: "Review deleted successfully",
        summary
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Invalid review identifier"
        });
      }

      const result = handleError(error);

      return res.status(result.status).json({
        message: result.message
      });
    }
  }
);

export default router;
