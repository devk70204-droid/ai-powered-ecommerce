import rateLimit from "express-rate-limit";
import { Router } from "express";
import { z } from "zod";
import Wishlist from "../models/Wishlist";
import Product from "../models/Product";
import { authenticate } from "../middleware/authenticate";

const router = Router();

const wishlistLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many wishlist requests. Please try again shortly."
  }
});

router.use(wishlistLimiter);
router.use(authenticate);

const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/);

const mergeSchema = z.object({
  productIds: z.array(idSchema).max(200)
});

async function getWishlist(userId: string) {
  const entries = await Wishlist.find({
    user: userId
  })
    .sort({ createdAt: -1 })
    .populate("product")
    .lean();

  return entries
    .map(entry => entry.product)
    .filter(product => product !== null);
}

// Retrieve customer wishlist

router.get("/", async (_req, res) => {
  try {
    const products = await getWishlist(
      res.locals.userId
    );

    return res.json({
      products,
      total: products.length
    });
  } catch (error) {
    console.error("Wishlist retrieval failed:", error);

    return res.status(500).json({
      message: "Unable to retrieve wishlist"
    });
  }
});

// Add product to wishlist

router.put("/:id", async (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid product ID"
    });
  }

  try {
    const userId = res.locals.userId;
    const productId = parsed.data;

    const exists = await Product.exists({
      _id: productId
    });

    if (!exists) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    await Wishlist.init();

    try {
      await Wishlist.updateOne(
        {
          user: userId,
          product: productId
        },
        {
          $setOnInsert: {
            user: userId,
            product: productId
          }
        },
        { upsert: true }
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) {
        throw error;
      }
    }

    return res.json({
      message: "Product saved to wishlist",
      saved: true
    });

  } catch (error) {
    console.error("Wishlist addition failed:", error);

    return res.status(500).json({
      message: "Unable to save product"
    });
  }
});

// Remove individual product

router.delete("/:id", async (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid product ID"
    });
  }

  try {
    await Wishlist.deleteOne({
      user: res.locals.userId,
      product: parsed.data
    });

    return res.json({
      message: "Product removed from wishlist",
      saved: false
    });

  } catch (error) {
    console.error("Wishlist removal failed:", error);

    return res.status(500).json({
      message: "Unable to remove product"
    });
  }
});

// Merge guest wishlist with account wishlist

router.post("/merge", async (req, res) => {
  const parsed = mergeSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid wishlist products"
    });
  }

  try {
    const userId = res.locals.userId;

    const uniqueIds = [
      ...new Set(
        parsed.data.productIds.map(id => id.toLowerCase())
      )
    ];

    const existingProducts = await Product.find({
      _id: { $in: uniqueIds }
    }).select("_id").lean();

    await Wishlist.init();

    for (const product of existingProducts) {
      try {
        await Wishlist.updateOne(
          {
            user: userId,
            product: product._id
          },
          {
            $setOnInsert: {
              user: userId,
              product: product._id
            }
          },
          { upsert: true }
        );
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) {
          throw error;
        }
      }
    }

    const products = await getWishlist(userId);

    return res.json({
      message: "Wishlist synchronized",
      accepted: existingProducts.length,
      skipped: uniqueIds.length - existingProducts.length,
      products,
      total: products.length
    });

  } catch (error) {
    console.error("Wishlist merge failed:", error);

    return res.status(500).json({
      message: "Unable to synchronize wishlist"
    });
  }
});

// Clear customer wishlist

router.delete("/", async (_req, res) => {
  try {
    const result = await Wishlist.deleteMany({
      user: res.locals.userId
    });

    return res.json({
      message: "Wishlist cleared",
      removed: result.deletedCount
    });

  } catch (error) {
    console.error("Wishlist clear failed:", error);

    return res.status(500).json({
      message: "Unable to clear wishlist"
    });
  }
});

export default router;
