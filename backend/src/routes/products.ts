import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Product from "../models/Product";

const router = Router();

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),

  minPrice: z.coerce.number().finite().min(0).optional(),
  maxPrice: z.coerce.number().finite().min(0).optional(),

  minRating: z.coerce.number().min(0).max(5).optional(),

  inStock: z.enum(["true", "false"]).optional(),

  sort: z.enum([
    "newest",
    "price-low",
    "price-high",
    "rating",
    "name-asc",
    "name-desc"
  ]).default("newest"),

  page: z.coerce.number().int().min(1).max(10000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(12),

  paginate: z.enum(["true", "false"]).default("false")
});

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const sortOptions: Record<
  string,
  Record<string, 1 | -1>
> = {
  newest: { createdAt: -1, _id: -1 },
  "price-low": { price: 1, _id: 1 },
  "price-high": { price: -1, _id: 1 },
  rating: { rating: -1, _id: 1 },
  "name-asc": { name: 1, _id: 1 },
  "name-desc": { name: -1, _id: 1 }
};

router.get("/", async (req, res) => {
  try {
    const parsed = querySchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Invalid product search parameters",
        errors: parsed.error.issues.map(issue => ({
          field: issue.path.join("."),
          message: issue.message
        }))
      });
    }

    const {
      search,
      category,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      sort,
      page,
      limit,
      paginate
    } = parsed.data;

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      return res.status(400).json({
        message: "Minimum price cannot exceed maximum price"
      });
    }

    const filter: Record<string, unknown> = {};

    if (search) {
      const safeSearch = escapeRegex(search);

      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { description: { $regex: safeSearch, $options: "i" } },
        { category: { $regex: safeSearch, $options: "i" } }
      ];
    }

    if (category && category.toLowerCase() !== "all") {
      filter.category = {
        $regex: `^${escapeRegex(category)}$`,
        $options: "i"
      };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};

      if (minPrice !== undefined) {
        priceFilter.$gte = minPrice;
      }

      if (maxPrice !== undefined) {
        priceFilter.$lte = maxPrice;
      }

      filter.price = priceFilter;
    }

    if (minRating !== undefined) {
      filter.rating = { $gte: minRating };
    }

    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    }

    if (inStock === "false") {
      filter.stock = { $lte: 0 };
    }

    const sorting = sortOptions[sort];

    // Preserve compatibility with the existing storefront.
    if (paginate === "false") {
      const products = await Product.find(filter)
        .sort(sorting)
        .lean();

      return res.json(products);
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sorting)
        .skip(skip)
        .limit(limit)
        .lean(),

      Product.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit);

    return res.json({
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Product search failed:", error);

    return res.status(500).json({
      message: "Unable to fetch products"
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    return res.json(product);

  } catch {
    return res.status(500).json({
      message: "Unable to fetch product"
    });
  }
});

export default router;
